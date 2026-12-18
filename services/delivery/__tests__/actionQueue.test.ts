import AsyncStorage from '@react-native-async-storage/async-storage';
import type { QueueItem } from '../actionQueue';
import { DEPENDENCY_REFUSED, _resetQueueForTests, dismiss, enqueue, flush, getQueue, onAuthRequired, setQueueUser, subscribe, undo, waitingCount } from '../actionQueue';

const offline = { status: 0, code: 'NETWORK_ERROR', message: 'Network error' };

beforeEach(async () => {
  await AsyncStorage.clear();
  _resetQueueForTests();
});

it('keeps actions on the phone across a restart, in order', async () => {
  await enqueue('A', [{ kind: 'delivered' }, { kind: 'paid' }], { now: 1000 });
  _resetQueueForTests(); // a fresh JS context reads AsyncStorage again
  const q = await getQueue();
  expect(q.map((i) => [i.orderId, i.action.kind, i.state])).toEqual([['A', 'delivered', 'waiting'], ['A', 'paid', 'waiting']]);
});

it('sends due items in order and removes them', async () => {
  await enqueue('A', [{ kind: 'delivered' }, { kind: 'paid' }], { now: 1000 });
  const send = jest.fn(async (_item: QueueItem) => ({}));
  expect(await flush(send, 1000)).toEqual({ sent: 2, refused: 0, stopped: false });
  expect(send.mock.calls.map(([i]) => i.action.kind)).toEqual(['delivered', 'paid']);
  expect(await getQueue()).toEqual([]);
});

it('does not send before sendAfter, and Undo removes the items before they go', async () => {
  const added = await enqueue('A', [{ kind: 'delivered' }, { kind: 'paid' }], { now: 1000, delayMs: 5000 });
  const send = jest.fn(async () => ({}));
  await flush(send, 3000);
  expect(send).not.toHaveBeenCalled();
  await undo(added.map((i) => i.id));
  await flush(send, 9000);
  expect(send).not.toHaveBeenCalled();
  expect(await getQueue()).toEqual([]);
});

it('no signal stops the run and keeps everything', async () => {
  await enqueue('A', [{ kind: 'delivered' }], { now: 1 });
  await enqueue('B', [{ kind: 'delivered' }], { now: 2 });
  const send = jest.fn(async () => { throw offline; });
  expect(await flush(send, 10)).toEqual({ sent: 0, refused: 0, stopped: true });
  expect(send).toHaveBeenCalledTimes(1);
  expect(waitingCount(await getQueue())).toBe(2);
});

it('a 5xx or 401 also stops and keeps the item for the next run', async () => {
  await enqueue('A', [{ kind: 'paid' }], { now: 1 });
  await flush(jest.fn(async () => { throw { status: 503, message: 'down' }; }), 10);
  await flush(jest.fn(async () => { throw { status: 401, message: 'expired' }; }), 10);
  expect(waitingCount(await getQueue())).toBe(1);
});

it('a 409 saying the order is already delivered counts as sent (the earlier response was lost)', async () => {
  await enqueue('A', [{ kind: 'delivered' }], { now: 1 });
  const send = jest.fn(async () => { throw { status: 409, message: 'Cannot change status from completed to delivered', details: { from: 'completed', to: 'delivered' } }; });
  expect(await flush(send, 10)).toEqual({ sent: 1, refused: 0, stopped: false });
  expect(await getQueue()).toEqual([]);
});

it('any other refusal is kept as refused with the server message, and the run goes on', async () => {
  await enqueue('A', [{ kind: 'failed', reason: 'Wrong address' }], { now: 1 });
  await enqueue('B', [{ kind: 'paid' }], { now: 2 });
  const send = jest.fn(async (i) => {
    if (i.orderId === 'A') throw { status: 409, message: 'Cannot change status from pending to delivery_failed', details: { from: 'pending' } };
    return {};
  });
  expect(await flush(send, 10)).toEqual({ sent: 1, refused: 1, stopped: false });
  const [left] = await getQueue();
  expect(left).toMatchObject({ orderId: 'A', state: 'refused', error: 'Cannot change status from pending to delivery_failed' });
  expect(waitingCount([left])).toBe(0);
  await flush(send, 20);
  expect(send).toHaveBeenCalledTimes(2); // a refused item is never re-sent
  await dismiss(left.id);
  expect(await getQueue()).toEqual([]);
});

it('one run at a time', async () => {
  await enqueue('A', [{ kind: 'paid' }], { now: 1 });
  let release: () => void = () => {};
  const send = jest.fn(() => new Promise<void>((r) => { release = r; }));
  const first = flush(send, 10);
  const second = flush(send, 10);
  expect(second).toBe(first);
  await new Promise((r) => setTimeout(r, 20)); // let the run reach send()
  expect(send).toHaveBeenCalledTimes(1);
  release();
  await first;
  expect(send).toHaveBeenCalledTimes(1);
});

it('subscribers hear every change', async () => {
  const seen: number[] = [];
  const off = subscribe((items) => seen.push(items.length));
  await enqueue('A', [{ kind: 'paid' }], { now: 1 });
  await flush(async () => ({}), 10);
  off();
  expect(seen).toEqual([1, 0]);
});

// v2 A1-A3

it('401 pauses the queue, keeps the items and asks for a new sign-in', async () => {
  await enqueue('A', [{ kind: 'delivered' }], { now: 1 });
  await enqueue('B', [{ kind: 'delivered' }], { now: 2 });
  const asked = jest.fn();
  onAuthRequired(asked);
  const send = jest.fn(async () => { throw { status: 401, message: 'expired' }; });
  expect(await flush(send, 10)).toEqual({ sent: 0, refused: 0, stopped: true, authRequired: true });
  expect(send).toHaveBeenCalledTimes(1);
  expect(asked).toHaveBeenCalledTimes(1);
  expect(waitingCount(await getQueue())).toBe(2);
});

it.each([408, 429])('%i is retried later, like a 5xx', async (status) => {
  await enqueue('A', [{ kind: 'paid' }], { now: 1 });
  expect(await flush(jest.fn(async () => { throw { status, message: 'later' }; }), 10)).toEqual({ sent: 0, refused: 0, stopped: true });
  expect(waitingCount(await getQueue())).toBe(1);
});

it('a payment queued with Delivered depends on it, and is refused when Delivered is refused', async () => {
  const [delivered, paid] = await enqueue('A', [{ kind: 'delivered' }, { kind: 'paid' }], { now: 1 });
  expect(paid.dependsOn).toBe(delivered.id);
  const send = jest.fn(async (i: any) => {
    if (i.action.kind === 'delivered') throw { status: 409, message: 'Cannot change status from pending to delivered', details: { from: 'pending' } };
    return {};
  });
  expect(await flush(send, 10)).toEqual({ sent: 0, refused: 2, stopped: false });
  expect(send).toHaveBeenCalledTimes(1); // the payment was never sent
  const q = await getQueue();
  expect(q.map((i) => [i.action.kind, i.state, i.error])).toEqual([
    ['delivered', 'refused', 'Cannot change status from pending to delivered'],
    ['paid', 'refused', DEPENDENCY_REFUSED],
  ]);
});

it('a payment on its own has no dependency', async () => {
  const [paid] = await enqueue('A', [{ kind: 'paid' }], { now: 1 });
  expect(paid.dependsOn).toBeUndefined();
});

it('each driver has their own queue on the phone', async () => {
  await setQueueUser('driver-1');
  await enqueue('A', [{ kind: 'delivered' }], { now: 1 });
  await setQueueUser('driver-2');
  expect(await getQueue()).toEqual([]);
  const send = jest.fn(async () => ({}));
  await flush(send, 10);
  expect(send).not.toHaveBeenCalled();
  expect(await AsyncStorage.getItem('rc_action_queue:driver-1')).toContain('"orderId":"A"');
  await setQueueUser('driver-1');
  expect((await getQueue()).map((i) => i.orderId)).toEqual(['A']);
});

it('nothing can be queued without a signed-in driver', async () => {
  await setQueueUser(null);
  await expect(enqueue('A', [{ kind: 'paid' }])).rejects.toThrow('No signed-in driver');
  expect(await getQueue()).toEqual([]);
});

it('tells listeners about each item the server accepted, including a 409 already-done', async () => {
  const { onSent } = require('../actionQueue');
  const seen: string[] = [];
  onSent((i: QueueItem) => seen.push(`${i.orderId}:${i.action.kind}`));
  await enqueue('A', [{ kind: 'delivered' }], { now: 1 });
  await enqueue('B', [{ kind: 'delivered' }], { now: 2 });
  await flush(jest.fn(async (i: QueueItem) => {
    if (i.orderId === 'B') throw { status: 409, message: 'x', details: { from: 'completed' } };
    return {};
  }), 10);
  expect(seen).toEqual(['A:delivered', 'B:delivered']);
});

// Review findings (2026-12-18)

it('a 401 pauses the queue: later runs send nothing and ask once, until the driver signs in again', async () => {
  await enqueue('A', [{ kind: 'paid' }], { now: 1 });
  const asked = jest.fn();
  onAuthRequired(asked);
  await flush(jest.fn(async () => { throw { status: 401, message: 'expired' }; }), 10);
  const send = jest.fn(async () => ({}));
  expect(await flush(send, 10)).toEqual({ sent: 0, refused: 0, stopped: true, authRequired: true });
  expect(send).not.toHaveBeenCalled();
  expect(asked).toHaveBeenCalledTimes(1);
  await setQueueUser('test-user'); // signing in again lifts the pause
  await flush(send, 10);
  expect(send).toHaveBeenCalledTimes(1);
});

it('Undo while Delivered is being sent is refused, and the payment still goes out', async () => {
  const added = await enqueue('A', [{ kind: 'delivered' }, { kind: 'paid' }], { now: 1 });
  let release: () => void = () => {};
  const send = jest.fn((i: QueueItem) => (i.action.kind === 'delivered' ? new Promise<void>((r) => { release = r; }) : Promise.resolve()));
  const run = flush(send, 10);
  await new Promise((r) => setTimeout(r, 20)); // Delivered is in flight
  expect(await undo(added.map((i) => i.id))).toBe(false);
  release();
  await run;
  expect(send.mock.calls.map(([i]) => i.action.kind)).toEqual(['delivered', 'paid']);
  expect(await getQueue()).toEqual([]);
});

it('Undo is all or nothing: once part of a handover is sent, nothing is removed', async () => {
  const added = await enqueue('A', [{ kind: 'delivered' }, { kind: 'paid' }], { now: 1 });
  await undo([added[0].id]); // both items are still waiting, so this one goes
  expect((await getQueue()).map((i) => i.id)).toEqual([added[1].id]);
  expect(await undo(added.map((i) => i.id))).toBe(false); // the first is gone: refuse
  expect((await getQueue()).map((i) => i.id)).toEqual([added[1].id]);
});

it('Dismiss removes every refused item of a card at once', async () => {
  await enqueue('A', [{ kind: 'delivered' }, { kind: 'paid' }], { now: 1 });
  await flush(jest.fn(async () => { throw { status: 409, message: 'Order cancelled', details: { from: 'cancelled' } }; }), 10);
  const ids = (await getQueue()).map((i) => i.id);
  expect(ids).toHaveLength(2);
  await dismiss(ids);
  expect(await getQueue()).toEqual([]);
});

it('a send requested during a run is picked up by the same run', async () => {
  await enqueue('A', [{ kind: 'paid' }], { now: 1 });
  let release: () => void = () => {};
  const send = jest.fn((i: QueueItem) => (i.orderId === 'A' ? new Promise<void>((r) => { release = r; }) : Promise.resolve()));
  const first = flush(send);
  await new Promise((r) => setTimeout(r, 20));
  await enqueue('B', [{ kind: 'paid' }]);
  expect(flush(send)).toBe(first);
  release();
  await first;
  expect(send.mock.calls.map(([i]) => i.orderId)).toEqual(['A', 'B']);
});
