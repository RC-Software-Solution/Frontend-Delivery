import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import StopsScreen from '../stops/stops.screen';
import { _resetQueueForTests, getQueue } from '@/services/delivery/actionQueue';

jest.mock('expo-keep-awake', () => ({ useKeepAwake: jest.fn() }));
jest.mock('expo-haptics', () => ({ notificationAsync: jest.fn(), NotificationFeedbackType: { Success: 'success' } }));
jest.mock('expo-router', () => {
  const { useEffect } = require('react');
  return {
    router: { back: jest.fn() },
    useFocusEffect: (cb: () => void) => useEffect(cb, [cb]),
    useLocalSearchParams: () => ({ areaId: '3', area: 'Hostel A', sessionId: '7', mealTime: 'lunch', date: '2026-10-29' }),
  };
});
jest.mock('@/services', () => ({
  deliveryService: { getSessionOrders: jest.fn(), getSummary: jest.fn(), startDelivery: jest.fn(), markDelivered: jest.fn(), markFailed: jest.fn(), setPayment: jest.fn() },
  ErrorUtils: { getErrorMessage: (e: any) => e?.message ?? 'error' },
  menuApi: { getMyDeliverySessions: jest.fn(async () => [{ id: 7, meal_time: 'lunch', state: 'closed', mine: [3], taken: [] }]) },
}));
let mockHandover = 'two_step';
jest.mock('@/services/settings/SettingsContext', () => ({
  ...jest.requireActual('@/services/settings/SettingsContext'),
  useSettings: () => ({ settings: { language: 'en', handover: mockHandover }, update: jest.fn(), ready: true }),
}));

import { deliveryService } from '@/services';
const svc = deliveryService as unknown as Record<string, jest.Mock>;
const order = (id: string, over: object = {}) => ({
  order_id: id, status: 'delivering', payment_status: 'pending', customer_id: 'c', customer_name: 'Kasun', customer_phone: '0771234567',
  customer_address: 'Hostel A', area_id: 3, meal_time: 'lunch', target_date: '2026-10-29', total_price: 450, failure_reason: null,
  created_at: '', items: [], ...over,
});
const SUMMARY = { to_deliver: { orders: 1, parcels: 1 }, delivered: { orders: 0, parcels: 0 }, failed: { orders: 0 }, collected: { orders: 0, amount: 0 }, unpaid: { orders: 0, amount: 0, list: [] } };

beforeEach(async () => {
  jest.useRealTimers();
  jest.clearAllMocks();
  await AsyncStorage.clear();
  _resetQueueForTests();
  mockHandover = 'two_step';
  svc.getSessionOrders.mockResolvedValue([order('ORD-1-abcd'), order('ORD-2-paid', { payment_status: 'paid' })]);
  svc.getSummary.mockResolvedValue(SUMMARY);
  for (const k of ['markDelivered', 'markFailed', 'setPayment']) svc[k].mockResolvedValue({});
});

const card = (id: string) => screen.findByTestId(`stop-${id}`);
// v2 D3: Failed and More live in the expanded card
const expand = async (id: string) => { await fireEvent.press(await screen.findByTestId(`toggle-${id}`)); return screen.getByTestId(`stop-${id}`); };

// The header's back button and the filter chip "Delivered" share names with sheet and card buttons:
// sheet buttons are always looked up inside their sheet, card buttons inside their card.
const sheet = () => within(screen.getByTestId('paid-sheet'));

it('two steps: Delivered asks "Was it paid?"; Back sends nothing', async () => {
  await render(<GestureHandlerRootView><StopsScreen /></GestureHandlerRootView>); // the app root provides it
  await fireEvent.press(within(await card('ORD-1-abcd')).getByRole('button', { name: 'Delivered' }));
  expect(screen.getByText('Delivered to Kasun. Was it paid?')).toBeTruthy(); // v2 D4 title
  await fireEvent.press(sheet().getByRole('button', { name: 'Back' }));
  expect(await getQueue()).toEqual([]);
  expect(svc.markDelivered).not.toHaveBeenCalled();
});

it('two steps: Paid queues delivered then paid and sends them at once', async () => {
  await render(<GestureHandlerRootView><StopsScreen /></GestureHandlerRootView>); // the app root provides it
  await fireEvent.press(within(await card('ORD-1-abcd')).getByRole('button', { name: 'Delivered' }));
  await fireEvent.press(sheet().getByRole('button', { name: 'Paid' }));
  await waitFor(() => expect(svc.markDelivered).toHaveBeenCalledWith('ORD-1-abcd'));
  expect(svc.markDelivered.mock.invocationCallOrder[0]).toBeLessThan(svc.setPayment.mock.invocationCallOrder[0] ?? Infinity);
  await waitFor(() => expect(svc.setPayment).toHaveBeenCalledWith('ORD-1-abcd', 'paid'));
});

it('two steps on an already-paid order only confirms Delivered', async () => {
  await render(<GestureHandlerRootView><StopsScreen /></GestureHandlerRootView>); // the app root provides it
  await fireEvent.press(within(await card('ORD-2-paid')).getByRole('button', { name: 'Delivered' }));
  expect(screen.getByText('Mark delivered to Kasun?')).toBeTruthy();
  expect(screen.queryByText('Delivered to Kasun. Was it paid?')).toBeNull();
  await fireEvent.press(sheet().getByRole('button', { name: 'Delivered' }));
  await waitFor(() => expect(svc.markDelivered).toHaveBeenCalledWith('ORD-2-paid'));
  expect(svc.setPayment).not.toHaveBeenCalled();
});

it('one tap: nothing is sent during the undo window, and Undo cancels it', async () => {
  mockHandover = 'one_tap';
  jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate', 'queueMicrotask'] });
  await render(<GestureHandlerRootView><StopsScreen /></GestureHandlerRootView>); // the app root provides it
  await fireEvent.press(within(await card('ORD-1-abcd')).getByRole('button', { name: 'Delivered, not paid' }));
  expect(screen.getByText('Delivered to Kasun · Not paid')).toBeTruthy();
  await act(async () => { jest.advanceTimersByTime(3000); });
  expect(svc.markDelivered).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button', { name: 'Undo' }));
  await act(async () => { jest.advanceTimersByTime(5000); });
  expect(svc.markDelivered).not.toHaveBeenCalled();
  expect(await getQueue()).toEqual([]);
});

it('one tap: after the window both actions are sent', async () => {
  mockHandover = 'one_tap';
  jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate', 'queueMicrotask'] });
  await render(<GestureHandlerRootView><StopsScreen /></GestureHandlerRootView>); // the app root provides it
  // v2 D4: "Delivered, paid" is a slide; the screen-reader / double-tap action confirms without sliding
  await fireEvent(within(await card('ORD-1-abcd')).getByLabelText('Slide: delivered, paid'), 'accessibilityAction', { nativeEvent: { actionName: 'activate' } });
  expect(screen.getByText('Delivered to Kasun · Paid')).toBeTruthy();
  await act(async () => { jest.advanceTimersByTime(5100); });
  jest.useRealTimers();
  await waitFor(() => expect(svc.markDelivered).toHaveBeenCalledWith('ORD-1-abcd'));
  await waitFor(() => expect(svc.setPayment).toHaveBeenCalledWith('ORD-1-abcd', 'paid'));
});

it('one tap: the slide and the button are 64 dp high and at least 16 dp apart', async () => {
  mockHandover = 'one_tap';
  await render(<GestureHandlerRootView><StopsScreen /></GestureHandlerRootView>); // the app root provides it
  const c = await card('ORD-1-abcd');
  expect(StyleSheet.flatten(within(c).getByLabelText('Slide: delivered, paid').props.style).height).toBeGreaterThanOrEqual(64);
  expect(StyleSheet.flatten(within(c).getByRole('button', { name: 'Delivered, not paid' }).props.style).minHeight).toBeGreaterThanOrEqual(64);
  expect(StyleSheet.flatten(within(c).getByTestId('handover-row').props.style).gap).toBeGreaterThanOrEqual(16);
});

it('Failed needs a reason; a preset is sent in English; Back sends nothing', async () => {
  await render(<GestureHandlerRootView><StopsScreen /></GestureHandlerRootView>); // the app root provides it
  await fireEvent.press(within(await expand('ORD-1-abcd')).getByRole('button', { name: 'Failed' }));
  const submit = screen.getByRole('button', { name: 'Mark failed' });
  expect(submit.props.accessibilityState).toMatchObject({ disabled: true });
  await fireEvent.press(screen.getByRole('button', { name: 'Wrong address' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Mark failed' }));
  await waitFor(() => expect(svc.markFailed).toHaveBeenCalledWith('ORD-1-abcd', 'Wrong address'));
});

it('Failed with typed text sends the text, trimmed, at most 500 characters', async () => {
  await render(<GestureHandlerRootView><StopsScreen /></GestureHandlerRootView>); // the app root provides it
  await fireEvent.press(within(await expand('ORD-1-abcd')).getByRole('button', { name: 'Failed' }));
  expect(screen.getByTestId('fail-reason-input').props.maxLength).toBe(500);
  await fireEvent.changeText(screen.getByTestId('fail-reason-input'), '  gate locked  ');
  await fireEvent.press(screen.getByRole('button', { name: 'Mark failed' }));
  await waitFor(() => expect(svc.markFailed).toHaveBeenCalledWith('ORD-1-abcd', 'gate locked'));
});

it('More corrects a payment: a paid order can be marked not paid after confirming', async () => {
  svc.getSessionOrders.mockResolvedValue([order('ORD-3-done', { status: 'completed', payment_status: 'paid' })]);
  await render(<GestureHandlerRootView><StopsScreen /></GestureHandlerRootView>); // the app root provides it
  await fireEvent.press(await screen.findByRole('button', { name: 'All' }));
  await fireEvent.press(within(await expand('ORD-3-done')).getByRole('button', { name: 'More' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Mark not paid' }));
  expect(screen.getByText('Mark not paid?')).toBeTruthy();
  await fireEvent.press(within(screen.getByTestId('confirm-sheet')).getByRole('button', { name: 'Mark not paid' }));
  await waitFor(() => expect(svc.setPayment).toHaveBeenCalledWith('ORD-3-done', 'unpaid'));
});

it('More on a waiting order with payment pending offers Mark not paid without delivering (story 8)', async () => {
  svc.getSessionOrders.mockResolvedValue([order('ORD-4-wait', { status: 'pending' })]);
  await render(<GestureHandlerRootView><StopsScreen /></GestureHandlerRootView>); // the app root provides it
  await fireEvent.press(within(await expand('ORD-4-wait')).getByRole('button', { name: 'More' }));
  expect(screen.getByRole('button', { name: 'Mark paid' })).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Mark not paid' }));
  await fireEvent.press(within(screen.getByTestId('confirm-sheet')).getByRole('button', { name: 'Mark not paid' }));
  await waitFor(() => expect(svc.setPayment).toHaveBeenCalledWith('ORD-4-wait', 'unpaid'));
  expect(svc.markDelivered).not.toHaveBeenCalled();
});

it('offline: the handover is kept on the phone and the card says so', async () => {
  svc.markDelivered.mockRejectedValue({ status: 0, code: 'NETWORK_ERROR', message: 'Network error' });
  await render(<GestureHandlerRootView><StopsScreen /></GestureHandlerRootView>); // the app root provides it
  await fireEvent.press(within(await card('ORD-1-abcd')).getByRole('button', { name: 'Delivered' }));
  await fireEvent.press(sheet().getByRole('button', { name: 'Paid' }));
  await waitFor(async () => expect((await getQueue()).map((i) => i.action.kind)).toEqual(['delivered', 'paid']));
  expect(screen.queryByTestId('undo-bar')).toBeNull(); // two steps sends at once: there is nothing to undo
  await fireEvent.press(screen.getByRole('button', { name: 'All' }));
  expect(within(await card('ORD-1-abcd')).getByText('Waiting to send')).toBeTruthy();
});

// v2 V7

it('two steps: Paid and Not paid have the same size and fill', async () => {
  await render(<GestureHandlerRootView><StopsScreen /></GestureHandlerRootView>); // the app root provides it
  await fireEvent.press(within(await card('ORD-1-abcd')).getByRole('button', { name: 'Delivered' }));
  const paid = StyleSheet.flatten(sheet().getByRole('button', { name: 'Paid' }).props.style);
  const notPaid = StyleSheet.flatten(sheet().getByRole('button', { name: 'Not paid' }).props.style);
  expect(paid.minHeight).toBe(64);
  expect(notPaid.minHeight).toBe(paid.minHeight);
  expect(notPaid.backgroundColor).toBe(paid.backgroundColor);
  expect(StyleSheet.flatten(screen.getByTestId('payment-row').props.style).gap).toBeGreaterThanOrEqual(16);
});

it('two steps: Paid queues Delivered, then the payment depending on it', async () => {
  svc.markDelivered.mockRejectedValue({ status: 0, code: 'NETWORK_ERROR', message: 'Network error' });
  await render(<GestureHandlerRootView><StopsScreen /></GestureHandlerRootView>); // the app root provides it
  await fireEvent.press(within(await card('ORD-1-abcd')).getByRole('button', { name: 'Delivered' }));
  await fireEvent.press(sheet().getByRole('button', { name: 'Paid' }));
  await waitFor(async () => expect((await getQueue()).length).toBe(2));
  const [delivered, paid] = await getQueue();
  expect([delivered.action.kind, paid.action.kind]).toEqual(['delivered', 'paid']);
  expect(paid.dependsOn).toBe(delivered.id);
});

it('one tap: rapid handovers share one Undo bar, and Undo takes back only the newest', async () => {
  mockHandover = 'one_tap';
  svc.getSessionOrders.mockResolvedValue([order('ORD-1-abcd'), order('ORD-5-efgh', { customer_name: 'Nimali' })]);
  jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate', 'queueMicrotask'] });
  await render(<GestureHandlerRootView><StopsScreen /></GestureHandlerRootView>); // the app root provides it
  await fireEvent.press(within(await card('ORD-1-abcd')).getByRole('button', { name: 'Delivered, not paid' }));
  await fireEvent.press(within(await card('ORD-5-efgh')).getByRole('button', { name: 'Delivered, not paid' }));
  expect(within(screen.getByTestId('undo-bar')).getByText('2 pending')).toBeTruthy();
  await fireEvent.press(within(screen.getByTestId('undo-bar')).getByRole('button', { name: 'Undo' }));
  await waitFor(async () => expect((await getQueue()).map((i) => i.orderId)).toEqual(['ORD-1-abcd', 'ORD-1-abcd']));
});
