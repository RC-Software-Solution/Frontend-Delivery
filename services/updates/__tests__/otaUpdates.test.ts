import AsyncStorage from '@react-native-async-storage/async-storage';
import { _resetQueueForTests, enqueue } from '@/services/delivery/actionQueue';
import { UpdatesApi, downloadUpdateIfIdle, queueIsIdle } from '../otaUpdates';

const fake = (over: Partial<UpdatesApi> = {}) => ({
  isEnabled: true,
  checkForUpdateAsync: jest.fn(async () => ({ isAvailable: true })),
  fetchUpdateAsync: jest.fn(async () => ({ isNew: true })),
  ...over,
});
const idle = async () => true;

beforeEach(async () => {
  await AsyncStorage.clear();
  _resetQueueForTests();
});

it('downloads an available update and never reloads', async () => {
  const u = fake();
  expect(await downloadUpdateIfIdle(u, idle)).toBe('downloaded');
  expect(u.fetchUpdateAsync).toHaveBeenCalledTimes(1);
  expect(u).not.toHaveProperty('reloadAsync');
});

it('does nothing where expo-updates is off (Expo Go, dev builds)', async () => {
  const u = fake({ isEnabled: false });
  expect(await downloadUpdateIfIdle(u, idle)).toBe('disabled');
  expect(u.checkForUpdateAsync).not.toHaveBeenCalled();
});

it('reports no update', async () => {
  const u = fake({ checkForUpdateAsync: jest.fn(async () => ({ isAvailable: false })) });
  expect(await downloadUpdateIfIdle(u, idle)).toBe('none');
  expect(u.fetchUpdateAsync).not.toHaveBeenCalled();
});

it('waits while a driver update is queued, also when one is queued during the check', async () => {
  const busy = fake();
  expect(await downloadUpdateIfIdle(busy, async () => false)).toBe('busy');
  expect(busy.checkForUpdateAsync).not.toHaveBeenCalled();

  const states = [true, false];
  const late = fake();
  expect(await downloadUpdateIfIdle(late, async () => states.shift()!)).toBe('busy');
  expect(late.checkForUpdateAsync).toHaveBeenCalled();
  expect(late.fetchUpdateAsync).not.toHaveBeenCalled();
});

it('never throws: a failed check or download leaves the installed bundle running', async () => {
  expect(await downloadUpdateIfIdle(fake({ checkForUpdateAsync: jest.fn(async () => { throw new Error('offline'); }) }), idle)).toBe('error');
  expect(await downloadUpdateIfIdle(fake({ fetchUpdateAsync: jest.fn(async () => { throw new Error('bad manifest'); }) }), idle)).toBe('error');
});

it('the queue is idle only with nothing waiting to send', async () => {
  expect(await queueIsIdle()).toBe(true);
  await enqueue('A', [{ kind: 'delivered' }], { delayMs: 60_000 }); // still in its Undo window
  expect(await queueIsIdle()).toBe(false);
  expect(await downloadUpdateIfIdle(fake())).toBe('busy');
});
