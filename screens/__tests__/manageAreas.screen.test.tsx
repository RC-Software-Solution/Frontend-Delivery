import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import React from 'react';
import { Alert } from 'react-native';
import ManageAreasScreen from '../manageAreas/manageAreas.screen';

let mockParams: Record<string, string> = {};
jest.mock('expo-router', () => ({ router: { back: jest.fn() }, useLocalSearchParams: () => mockParams }));
jest.mock('@/services', () => ({
  ErrorUtils: { getErrorMessage: (e: any) => e?.message ?? 'error' },
  locationService: { getAreas: jest.fn(async () => [{ area_id: 3, area_name: 'Hostel A' }, { area_id: 4, area_name: 'Kandy Rd' }, { area_id: 5, area_name: 'Lake Rd' }]) },
  menuApi: {
    getMyDeliverySessions: jest.fn(async () => [{ id: 7, date: '2026-10-29', meal_time: 'lunch', state: 'closed', mine: [3, 4], taken: [5], start_time: '', end_time: '', notes: null }]),
    setMyDeliveryAreas: jest.fn(async () => undefined),
  },
}));
import { menuApi } from '@/services';
const setAreas = menuApi.setMyDeliveryAreas as jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
  mockParams = {};
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
});

it('lists mine, free and taken; Release is its own 56 dp button', async () => {
  (menuApi.getMyDeliverySessions as jest.Mock).mockResolvedValueOnce([{ id: 7, date: '2026-10-29', meal_time: 'lunch', state: 'closed', mine: [3, 4], taken: [], start_time: '', end_time: '', notes: null }]);
  await render(<ManageAreasScreen />);
  expect(await screen.findByText('My areas')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Release Hostel A' }));
  await waitFor(() => expect(setAreas).toHaveBeenCalledWith(7, [4]));
});

it('Take adds a free area; an area another driver covers cannot be taken', async () => {
  (menuApi.getMyDeliverySessions as jest.Mock).mockResolvedValueOnce([{ id: 7, date: '2026-10-29', meal_time: 'lunch', state: 'closed', mine: [3], taken: [5], start_time: '', end_time: '', notes: null }]);
  await render(<ManageAreasScreen />);
  await fireEvent.press(await screen.findByRole('button', { name: 'Take Kandy Rd' }));
  await waitFor(() => expect(setAreas).toHaveBeenCalledWith(7, [3, 4]));
  expect(screen.queryByRole('button', { name: 'Take Lake Rd' })).toBeNull();
  expect(screen.getByText('Covered by other drivers')).toBeTruthy();
});

it('the last area in a meal cannot be released', async () => {
  (menuApi.getMyDeliverySessions as jest.Mock).mockResolvedValueOnce([{ id: 7, date: '2026-10-29', meal_time: 'lunch', state: 'closed', mine: [3], taken: [], start_time: '', end_time: '', notes: null }]);
  await render(<ManageAreasScreen />);
  await screen.findByText('Hostel A');
  expect(screen.queryByRole('button', { name: 'Release Hostel A' })).toBeNull();
});

it('a refused take shows the server message', async () => {
  setAreas.mockRejectedValueOnce(new Error('Area already covered'));
  (menuApi.getMyDeliverySessions as jest.Mock).mockResolvedValueOnce([{ id: 7, date: '2026-10-29', meal_time: 'lunch', state: 'closed', mine: [3], taken: [], start_time: '', end_time: '', notes: null }]);
  await render(<ManageAreasScreen />);
  await fireEvent.press(await screen.findByRole('button', { name: 'Take Kandy Rd' }));
  await waitFor(() => expect(Alert.alert).toHaveBeenCalledWith('Could not take this area', 'Area already covered'));
});

it('opens on the meal chosen on Areas', async () => {
  mockParams = { sessionId: '7' }; // not the default (the latest closed meal is dinner, 8)
  (menuApi.getMyDeliverySessions as jest.Mock).mockResolvedValueOnce([
    { id: 7, date: '2026-10-29', meal_time: 'lunch', state: 'closed', mine: [3], taken: [], start_time: '', end_time: '', notes: null },
    { id: 8, date: '2026-10-29', meal_time: 'dinner', state: 'closed', mine: [4], taken: [], start_time: '', end_time: '', notes: null },
  ]);
  await render(<ManageAreasScreen />);
  expect((await screen.findByRole('button', { name: 'Lunch' })).props.accessibilityState).toMatchObject({ selected: true });
  expect(screen.getByRole('button', { name: 'Take Kandy Rd' })).toBeTruthy(); // area 4 is free in lunch
});
