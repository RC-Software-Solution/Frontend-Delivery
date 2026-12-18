import { loadOverview, pickSession } from '../areaOverview';

jest.mock('@/services', () => ({
  menuApi: { getMyDeliverySessions: jest.fn() },
  locationService: { getAreas: jest.fn() },
  deliveryService: { getSummary: jest.fn() },
  ErrorUtils: { getErrorMessage: (e: any) => e?.message ?? 'error' },
}));
import { deliveryService, locationService, menuApi } from '@/services';
const sessionsMock = menuApi.getMyDeliverySessions as jest.Mock;
const areasMock = locationService.getAreas as jest.Mock;
const summaryMock = deliveryService.getSummary as jest.Mock;

const s = (id: number, meal_time: string, state: string, mine: number[] = [3]) =>
  ({ id, date: '2026-10-29', meal_time, start_time: '', end_time: '', notes: null, state, mine, taken: [] }) as any;
const SUMMARY = { to_deliver: { orders: 8, parcels: 12 }, delivered: { orders: 5, parcels: 6 }, failed: { orders: 0 }, collected: { orders: 4, amount: 2250 }, unpaid: { orders: 1, amount: 450, list: [] } };

beforeEach(() => {
  jest.clearAllMocks();
  areasMock.mockResolvedValue([{ area_id: 3, area_name: 'Hostel A' }, { area_id: 4, area_name: 'Kandy Rd' }]);
  summaryMock.mockResolvedValue(SUMMARY);
});

it('picks the chosen session, else the latest closed one, else the first open, else the first', () => {
  const list = [s(1, 'breakfast', 'closed'), s(2, 'lunch', 'closed'), s(3, 'dinner', 'open')];
  expect(pickSession(list, 3)?.id).toBe(3);
  expect(pickSession(list, 99)?.id).toBe(2);
  expect(pickSession([s(1, 'breakfast', 'upcoming'), s(2, 'lunch', 'open')])?.id).toBe(2);
  expect(pickSession([s(1, 'breakfast', 'upcoming')])?.id).toBe(1);
  expect(pickSession([])).toBeNull();
});

it('one row per area I hold in that meal, named, with its counts', async () => {
  sessionsMock.mockResolvedValue([s(2, 'lunch', 'closed', [3, 4])]);
  const o = await loadOverview();
  expect(o.session?.id).toBe(2);
  expect(o.rows.map((r) => [r.areaId, r.name, r.summary?.to_deliver.orders])).toEqual([[3, 'Hostel A', 8], [4, 'Kandy Rd', 8]]);
  expect(summaryMock).toHaveBeenCalledWith({ area_id: 3, meal_time: 'lunch' });
  expect(summaryMock).toHaveBeenCalledWith({ area_id: 4, meal_time: 'lunch' });
});

it('a failing area keeps the others', async () => {
  sessionsMock.mockResolvedValue([s(2, 'lunch', 'closed', [3, 4])]);
  summaryMock.mockImplementation(async ({ area_id }: any) => { if (area_id === 4) throw new Error('You do not cover this area today'); return SUMMARY; });
  const o = await loadOverview();
  expect(o.rows[0].summary).toBeTruthy();
  expect(o.rows[1]).toMatchObject({ areaId: 4, summary: null, error: 'You do not cover this area today' });
});

it('no session today gives no rows and asks no summaries', async () => {
  sessionsMock.mockResolvedValue([]);
  expect(await loadOverview()).toEqual({ sessions: [], session: null, rows: [] });
  expect(summaryMock).not.toHaveBeenCalled();
});

it('a failing sessions call rejects', async () => {
  sessionsMock.mockRejectedValue(new Error('Network error'));
  await expect(loadOverview()).rejects.toThrow('Network error');
});
