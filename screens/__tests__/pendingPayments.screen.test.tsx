import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import React from 'react';
import PendingPaymentsScreen from '../pendingPayments/pendingPayments.screen';
import { _resetQueueForTests } from '@/services/delivery/actionQueue';

jest.mock('expo-router', () => {
  const { useEffect } = require('react');
  return { useFocusEffect: (cb: () => void) => useEffect(cb, [cb]) };
});
jest.mock('expo-haptics', () => ({ notificationAsync: jest.fn(), NotificationFeedbackType: { Success: 'success' } }));
jest.mock('@/services', () => ({
  deliveryService: { getUnpaidOrders: jest.fn(), setPayment: jest.fn() },
  menuApi: { getMyDeliverySessions: jest.fn(async () => [{ id: 1, meal_time: 'breakfast', state: 'closed', mine: [3], taken: [] }, { id: 2, meal_time: 'lunch', state: 'open', mine: [3, 4], taken: [] }]) },
  locationService: { getAreas: jest.fn(async () => [{ area_id: 3, area_name: 'Hostel A' }, { area_id: 4, area_name: 'Kandy Rd' }]) },
  ErrorUtils: { getErrorMessage: (e: any) => e?.message ?? 'error' },
}));
jest.mock('@/services/delivery/orderView', () => ({ ...jest.requireActual('@/services/delivery/orderView'), colomboToday: () => '2026-10-29' }));

import { deliveryService } from '@/services';
const svc = deliveryService as unknown as Record<'getUnpaidOrders' | 'setPayment', jest.Mock>;
const order = (order_id: string, area_id: number, target_date: string, total_price: number, status = 'delivered') => ({
  order_id, status, payment_status: 'unpaid', customer_id: 'c', customer_name: `Name ${order_id}`, customer_phone: '0771234567',
  customer_address: `Room ${order_id}`, area_id, meal_time: 'lunch', target_date, total_price, failure_reason: null, created_at: '', items: [],
});

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  _resetQueueForTests();
  svc.getUnpaidOrders.mockImplementation(async (areaId: number) => (areaId === 3 ? [order('ORD-A', 3, '2026-10-28', 100), order('ORD-B', 3, '2026-10-29', 200, 'delivery_failed')] : [order('ORD-C', 4, '2026-10-29', 50)]));
  svc.setPayment.mockResolvedValue({});
});

it('every area I hold today, once each, grouped by day with totals', async () => {
  await render(<PendingPaymentsScreen />);
  expect(await screen.findByText('Today · 2 orders · Rs 250.00')).toBeTruthy();
  expect(screen.getByText('2026-10-28 · 1 orders · Rs 100.00')).toBeTruthy();
  expect(screen.getByText('Outstanding: 3 orders · Rs 350.00')).toBeTruthy();
  expect(within(screen.getByTestId('unpaid-ORD-B')).getByText('Failed')).toBeTruthy();
  expect(within(screen.getByTestId('unpaid-ORD-C')).getByText('Kandy Rd')).toBeTruthy();
  expect(svc.getUnpaidOrders.mock.calls.map(([id]) => id).sort()).toEqual([3, 4]);
});

it('searches by address and by short reference', async () => {
  await render(<PendingPaymentsScreen />);
  await fireEvent.changeText(await screen.findByPlaceholderText('Search name, #ref or phone'), 'room ord-a');
  expect(screen.getByTestId('unpaid-ORD-A')).toBeTruthy();
  expect(screen.queryByTestId('unpaid-ORD-B')).toBeNull();
});

it('Mark paid asks first, then queues and sends it', async () => {
  await render(<PendingPaymentsScreen />);
  await fireEvent.press(within(await screen.findByTestId('unpaid-ORD-A')).getByRole('button', { name: 'Mark paid' }));
  expect(screen.getByText('Mark paid?')).toBeTruthy();
  await fireEvent.press(within(screen.getByTestId('confirm-sheet')).getByRole('button', { name: 'Mark paid' }));
  await waitFor(() => expect(svc.setPayment).toHaveBeenCalledWith('ORD-A', 'paid'));
});

it('empty and error states', async () => {
  svc.getUnpaidOrders.mockResolvedValue([]);
  await render(<PendingPaymentsScreen />);
  expect(await screen.findByText('No unpaid orders')).toBeTruthy();
  svc.getUnpaidOrders.mockRejectedValue({ status: 0, code: 'NETWORK_ERROR', message: 'x' });
  await render(<PendingPaymentsScreen />);
  expect(await screen.findByText("Couldn't load unpaid orders")).toBeTruthy();
});
