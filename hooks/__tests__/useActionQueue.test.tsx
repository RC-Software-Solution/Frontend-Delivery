import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, render, screen, waitFor } from '@testing-library/react-native';
import React from 'react';
import { AppState, Text } from 'react-native';
import { _resetQueueForTests, enqueue, getQueue } from '@/services/delivery/actionQueue';
import { QueueRunner, useActionQueue } from '../useActionQueue';

jest.mock('expo-router', () => ({ router: { replace: jest.fn() } }));
jest.mock('@/services', () => ({
  authService: { getCurrentUser: jest.fn(async () => ({ id: 'test-user' })) },
  deliveryService: { markDelivered: jest.fn(async () => ({})), markFailed: jest.fn(async () => ({})), setPayment: jest.fn(async () => ({})) },
}));
import { deliveryService } from '@/services';
const svc = deliveryService as unknown as Record<'markDelivered' | 'markFailed' | 'setPayment', jest.Mock>;

function Count() {
  return <Text>{`queued:${useActionQueue().length}`}</Text>;
}

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  _resetQueueForTests();
});

it('the hook follows the queue', async () => {
  await render(<Count />);
  expect(await screen.findByText('queued:0')).toBeTruthy();
  await act(async () => { await enqueue('A', [{ kind: 'paid' }], { delayMs: 60_000 }); });
  expect(screen.getByText('queued:1')).toBeTruthy();
});

it('the runner sends on mount, mapping each action to the right service call', async () => {
  await enqueue('A', [{ kind: 'delivered' }, { kind: 'unpaid' }]);
  await enqueue('B', [{ kind: 'failed', reason: 'Wrong address' }]);
  await render(<QueueRunner />);
  await waitFor(() => expect(svc.markFailed).toHaveBeenCalledWith('B', 'Wrong address'));
  expect(svc.markDelivered).toHaveBeenCalledWith('A');
  expect(svc.setPayment).toHaveBeenCalledWith('A', 'unpaid');
  await waitFor(async () => expect(await getQueue()).toEqual([]));
});

it('the runner sends again when the app comes back to the foreground', async () => {
  const listeners: ((s: string) => void)[] = [];
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_t, l: any) => { listeners.push(l); return { remove: jest.fn() } as any; });
  await render(<QueueRunner />);
  await act(async () => { await new Promise((r) => setTimeout(r, 20)); }); // the mount run finishes on an empty queue
  await enqueue('A', [{ kind: 'paid' }], { now: 0 });
  await act(async () => { listeners.forEach((l) => l('active')); });
  await waitFor(() => expect(svc.setPayment).toHaveBeenCalledWith('A', 'paid'));
});

it('the runner opens the queue of the signed-in driver', async () => {
  _resetQueueForTests(null);
  await render(<QueueRunner />);
  await waitFor(async () => expect(await AsyncStorage.getItem('rc_action_queue:test-user')).toBeNull());
  await act(async () => { await new Promise((r) => setTimeout(r, 20)); });
  await enqueue('A', [{ kind: 'paid' }], { now: 0 }); // would throw without a driver
  expect((await getQueue()).length).toBe(1);
});
