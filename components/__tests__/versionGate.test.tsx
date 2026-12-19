import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import React from 'react';
import { AppState, Linking } from 'react-native';
import { _resetQueueForTests, enqueue, getQueue } from '@/services/delivery/actionQueue';
import { QueueRunner } from '@/hooks/useActionQueue';
import { deliveryService } from '@/services';
import { fetchAppVersion } from '@/services/appVersion/versionGate';
import { VersionGate } from '../VersionGate';

// The request itself (timeouts, errors, non-2xx) is tested in services/appVersion; here null is "no answer".
jest.mock('@/services/appVersion/versionGate', () => ({ ...jest.requireActual('@/services/appVersion/versionGate'), fetchAppVersion: jest.fn() }));
const ask = fetchAppVersion as jest.Mock;
jest.mock('expo-constants', () => ({ __esModule: true, default: { expoConfig: { version: '1.0.0' } } }));
jest.mock('expo-router', () => ({ router: { replace: jest.fn() } }));
jest.mock('@/services', () => ({
  authService: { getCurrentUser: jest.fn(async () => ({ id: 'test-user' })) },
  deliveryService: { markDelivered: jest.fn(async () => ({})), markFailed: jest.fn(async () => ({})), setPayment: jest.fn(async () => ({})) },
}));
const svc = deliveryService as unknown as Record<'markDelivered' | 'setPayment', jest.Mock>;

const STORE = 'https://apps.apple.com/app/id123';
const answer = (min: string, latest: string, update_url = STORE) =>
  ask.mockResolvedValue({ app: 'delivery', platform: 'ios', min_version: min, latest_version: latest, update_url });
const noAnswer = () => ask.mockResolvedValue(null);

let appStateListeners: ((s: string) => void)[] = [];
beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  _resetQueueForTests();
  appStateListeners = [];
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_t, l: any) => { appStateListeners.push(l); return { remove: jest.fn() } as any; });
  jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
});afterEach(() => jest.restoreAllMocks());

// Lets the launch check run and answer
const settle = () => act(async () => { await new Promise((r) => setTimeout(r, 20)); });

it('below min_version it blocks with an Update button that opens the store link', async () => {
  answer('1.1.0', '1.2.0');
  await render(<VersionGate />);
  expect(await screen.findByText('Update the app')).toBeTruthy();
  expect(ask).toHaveBeenCalledWith(expect.stringMatching(/\/api$/), 'ios');
  await fireEvent.press(screen.getByRole('button', { name: 'Update' }));
  expect(Linking.openURL).toHaveBeenCalledWith(STORE);
  expect(screen.queryByRole('button', { name: 'Later' })).toBeNull(); // cannot be dismissed
});

it('while blocked, queued driver updates still send, and the screen says so until they are gone', async () => {
  answer('2.0.0', '2.0.0');
  svc.markDelivered.mockImplementation(() => new Promise(() => undefined)); // offline: never answers
  await enqueue('A', [{ kind: 'delivered' }, { kind: 'paid' }], { now: 0 });
  await render(<><QueueRunner /><VersionGate /></>);
  expect(await screen.findByText('Update the app')).toBeTruthy();
  expect(await screen.findByText(/2 order updates are still waiting to send/)).toBeTruthy();
  expect(svc.markDelivered).toHaveBeenCalledWith('A');

  svc.markDelivered.mockResolvedValue({});
  _resetQueueForTests(); // the stuck send is forgotten, as after a restart; the items are still stored
  await act(async () => { appStateListeners.forEach((l) => l('active')); });
  await waitFor(async () => expect(await getQueue()).toEqual([]));
  expect(svc.setPayment).toHaveBeenCalledWith('A', 'paid');
});

it('with no store link the block says where to update', async () => {
  answer('2.0.0', '2.0.0', '');
  await render(<VersionGate />);
  expect(await screen.findByText('Update RC Delivery from the App Store or Google Play.')).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Update' })).toBeNull();
});

it('below latest_version only it shows a note the driver can dismiss', async () => {
  answer('1.0.0', '1.2.0');
  await render(<VersionGate />);
  expect(await screen.findByText('A new version is available')).toBeTruthy();
  expect(screen.queryByText('Update the app')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Later' }));
  expect(screen.queryByText('A new version is available')).toBeNull();
});

it.each([
  ['no answer (offline, timeout, the endpoint not deployed yet)', noAnswer],
  ['a min of 0.0.0', () => answer('0.0.0', '0.0.0')],
])('fails open: %s shows nothing', async (_name, setup) => {
  setup();
  await render(<VersionGate />);
  await waitFor(() => expect(ask).toHaveBeenCalledTimes(1));
  await settle();
  expect(screen.queryByText('Update the app')).toBeNull();
  expect(screen.queryByText('A new version is available')).toBeNull();
});

it('after no answer it asks again on a return to the foreground a minute later', async () => {
  const clock = jest.spyOn(Date, 'now').mockReturnValue(1_000_000);
  noAnswer();
  await render(<VersionGate />);
  await waitFor(() => expect(ask).toHaveBeenCalledTimes(1));
  await settle();
  answer('2.0.0', '2.0.0');
  clock.mockReturnValue(1_061_000);
  await act(async () => { appStateListeners.forEach((l) => l('active')); });
  expect(await screen.findByText('Update the app')).toBeTruthy();
});

it('after an answer it does not ask again on a quick return to the foreground', async () => {
  answer('1.0.0', '1.0.0');
  await render(<VersionGate />);
  await waitFor(() => expect(ask).toHaveBeenCalledTimes(1));
  await settle();
  await act(async () => { appStateListeners.forEach((l) => l('active')); });
  await settle();
  expect(ask).toHaveBeenCalledTimes(1);
});
