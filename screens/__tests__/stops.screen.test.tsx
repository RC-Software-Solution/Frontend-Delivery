import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import React from 'react';
import { Linking } from 'react-native';
import StopsScreen from '../stops/stops.screen';

jest.mock('expo-keep-awake', () => ({ useKeepAwake: jest.fn() }));
jest.mock('expo-router', () => {
  const { useEffect } = require('react');
  return {
    router: { back: jest.fn() },
    useFocusEffect: (cb: () => void) => useEffect(cb, [cb]),
    useLocalSearchParams: () => ({ areaId: '3', area: 'Hostel A', sessionId: '7', mealTime: 'lunch', date: '2026-10-29' }),
  };
});
let mockSessionState = 'closed';
jest.mock('@/services', () => ({
  deliveryService: { getSessionOrders: jest.fn(), getSummary: jest.fn(), startDelivery: jest.fn() },
  ErrorUtils: { getErrorMessage: (e: any) => e?.message ?? 'error' },
  menuApi: { getMyDeliverySessions: jest.fn(async () => [{ id: 7, meal_time: 'lunch', state: mockSessionState, mine: [3], taken: [] }]) },
}));
let mockQueue: any[] = [];
const mockSent = { sent: [], loaded: () => undefined };
jest.mock('@/hooks/useActionQueue', () => ({ useActionQueue: () => mockQueue, useSentSinceLoad: () => mockSent }));

import { deliveryService } from '@/services';
const svc = deliveryService as unknown as Record<'getSessionOrders' | 'getSummary' | 'startDelivery', jest.Mock>;

const order = (id: string, over: object = {}) => ({
  order_id: `ORD-1-${id}000`, status: 'delivering', payment_status: 'pending', customer_id: 'c', customer_name: `Name ${id}`,
  customer_phone: `07712340${id.charCodeAt(0) % 10}0`, customer_address: 'Hostel A', area_id: 3, meal_time: 'lunch',
  target_date: '2026-10-29', total_price: 450, failure_reason: null, created_at: '',
  items: [{ food_name: 'Rice', quantity: 2, price: 225, meal_type: 'veg' }], ...over,
});
const SUMMARY = { to_deliver: { orders: 4, parcels: 6 }, delivered: { orders: 2, parcels: 3 }, failed: { orders: 1 }, collected: { orders: 2, amount: 900 }, unpaid: { orders: 1, amount: 450, list: [] } };

beforeEach(() => {
  jest.clearAllMocks();
  mockSessionState = 'closed';
  mockQueue = [];
  svc.getSessionOrders.mockResolvedValue([
    order('a', { customer_name: 'Kasun Perera', customer_phone: '0771111234' }),
    order('b', { customer_name: 'kasun perera', customer_phone: '0772225678' }),
    order('c', { customer_name: 'Nimal', customer_address: 'Hostel B' }),
    order('d', { status: 'pending' }),
    order('v', { status: 'completed', payment_status: 'paid' }),
    order('x', { status: 'cancelled' }),
  ]);
  svc.getSummary.mockResolvedValue(SUMMARY);
  svc.startDelivery.mockResolvedValue({ message: '1 orders are on the way', moved: 1, order_ids: [] });
});

it('loads this area and meal, shows the counts and groups orders by address', async () => {
  await render(<StopsScreen />);
  expect(await screen.findByText('Hostel A · 3 orders')).toBeTruthy();
  expect(screen.getByText('Hostel B · 1 orders')).toBeTruthy();
  expect(screen.getByText('4 orders · 6 parcels')).toBeTruthy();
  expect(svc.getSessionOrders).toHaveBeenCalledWith({ area_id: 3, meal_time: 'lunch', target_date: '2026-10-29' });
  expect(screen.queryByTestId('stop-ORD-1-v000')).toBeNull(); // delivered is not in "To deliver"
  expect(screen.queryByTestId('stop-ORD-1-x000')).toBeNull();
});

it('same name twice shows the last four phone digits on both; a unique name does not', async () => {
  await render(<StopsScreen />);
  expect(within(await screen.findByTestId('stop-ORD-1-a000')).getByText('Phone …1234')).toBeTruthy();
  expect(within(screen.getByTestId('stop-ORD-1-b000')).getByText('Phone …5678')).toBeTruthy();
  expect(within(screen.getByTestId('stop-ORD-1-c000')).queryByText(/Phone …/)).toBeNull();
});

it('every card shows its short reference, and search finds it', async () => {
  await render(<StopsScreen />);
  // v2 A4: shortRef('ORD-1-c000') is '#CDDD' (0 -> D)
  expect(within(await screen.findByTestId('stop-ORD-1-c000')).getByText('#CDDD')).toBeTruthy();
  await fireEvent.changeText(screen.getByPlaceholderText('Search name, #ref or phone'), '#cddd');
  expect(screen.getByTestId('stop-ORD-1-c000')).toBeTruthy();
  expect(screen.queryByTestId('stop-ORD-1-a000')).toBeNull();
});

it('Call opens the dialler with the customer phone', async () => {
  const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  await render(<StopsScreen />);
  await fireEvent.press(await screen.findByTestId('toggle-ORD-1-c000')); // v2 D3: Call is in the expanded card
  await fireEvent.press(within(screen.getByTestId('stop-ORD-1-c000')).getByRole('button', { name: 'Call Nimal' }));
  expect(open).toHaveBeenCalledWith(expect.stringMatching(/^tel:0771234/));
});

it('filters: Delivered shows the delivered order; All shows everything but cancelled', async () => {
  await render(<StopsScreen />);
  // "Delivered" is also the hand-over button's name on every card: look inside the filter row
  await fireEvent.press(within(await screen.findByTestId('filter-row')).getByRole('button', { name: 'Delivered' }));
  expect(screen.getByTestId('stop-ORD-1-v000')).toBeTruthy();
  await fireEvent.press(within(screen.getByTestId('filter-row')).getByRole('button', { name: 'All' }));
  expect(screen.getByTestId('stop-ORD-1-d000')).toBeTruthy();
  expect(screen.queryByTestId('stop-ORD-1-x000')).toBeNull();
});

it('Start delivery waits for ordering to close', async () => {
  mockSessionState = 'open';
  await render(<StopsScreen />);
  expect(await screen.findByText('Available after ordering closes')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Start delivery' }).props.accessibilityState).toMatchObject({ disabled: true });
});

it('Start delivery asks, starts, and reloads', async () => {
  await render(<StopsScreen />);
  await fireEvent.press(await screen.findByRole('button', { name: 'Start delivery' }));
  expect(screen.getByText('Start delivery?')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Start' }));
  await waitFor(() => expect(svc.startDelivery).toHaveBeenCalledWith({ area_id: 3, meal_time: 'lunch' }));
  await waitFor(() => expect(svc.getSessionOrders).toHaveBeenCalledTimes(2));
});

it('a waiting action shows on its card and moves it out of To deliver; a refused one shows the message and can be dismissed', async () => {
  mockQueue = [{ id: 'q1', orderId: 'ORD-1-a000', action: { kind: 'delivered' }, createdAt: 1, sendAfter: 1, state: 'waiting' }];
  const { rerender } = await render(<StopsScreen />);
  expect(await screen.findByText('Hostel A · 2 orders')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'All' }));
  expect(within(screen.getByTestId('stop-ORD-1-a000')).getByText('Waiting to send')).toBeTruthy();
  mockQueue = [{ id: 'q2', orderId: 'ORD-1-c000', action: { kind: 'paid' }, createdAt: 1, sendAfter: 1, state: 'refused', error: 'Order not found' }];
  await rerender(<StopsScreen />);
  expect(within(screen.getByTestId('stop-ORD-1-c000')).getByText('Not sent: Order not found')).toBeTruthy();
  expect(within(screen.getByTestId('stop-ORD-1-c000')).getByRole('button', { name: 'Dismiss' })).toBeTruthy();
});

it('a slow earlier reload cannot overwrite a newer one', async () => {
  await render(<StopsScreen />);
  await screen.findByText('Hostel A · 3 orders');
  let release: (v: unknown[]) => void = () => {};
  svc.getSessionOrders.mockReturnValueOnce(new Promise((r) => { release = r; })).mockResolvedValueOnce([order('c', { customer_name: 'Nimal', customer_address: 'Hostel B' })]);
  await act(async () => { screen.getByTestId('stops-list').props.refreshControl.props.onRefresh(); });
  await act(async () => { screen.getByTestId('stops-list').props.refreshControl.props.onRefresh(); });
  expect(await screen.findByText('Hostel B · 1 orders')).toBeTruthy();
  await act(async () => { release([order('a'), order('b')]); });
  expect(screen.queryByText('Hostel A · 2 orders')).toBeNull();
});
