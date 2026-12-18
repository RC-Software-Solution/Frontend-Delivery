import type { QueueItem } from '../actionQueue';
import { pendingBar } from '../pendingBar';

const item = (id: string, batch: string, sendAfter: number, kind: 'delivered' | 'paid' = 'delivered', state: QueueItem['state'] = 'waiting'): QueueItem =>
  ({ id, orderId: 'o' + batch, action: { kind }, sendAfter, createdAt: sendAfter - 5000, state, batch });

it('is empty when nothing is inside its undo window', () => {
  expect(pendingBar([], 1000)).toEqual({ count: 0, secondsLeft: 0, lastIds: [], lastOrderId: null });
  expect(pendingBar([item('a', '1', 900)], 1000).count).toBe(0);
});

it('counts handovers (not items) still inside their window; Undo takes the newest whole handover', () => {
  const items = [
    item('a1', 'A', 3000), item('a2', 'A', 3000, 'paid'), // one handover: delivered + paid
    item('b1', 'B', 6000), item('b2', 'B', 6000, 'paid'),
    item('c1', 'C', 900), // already past its window
  ];
  expect(pendingBar(items, 1000)).toEqual({ count: 2, secondsLeft: 5, lastIds: ['b1', 'b2'], lastOrderId: 'oB' });
});

it('ignores refused items', () => {
  expect(pendingBar([item('a', 'A', 3000, 'delivered', 'refused')], 1000).count).toBe(0);
});

it('an item inside the grace period before its send is no longer offered for Undo', () => {
  expect(pendingBar([item('a', 'A', 1300)], 1000, 400).count).toBe(0);
  expect(pendingBar([item('a', 'A', 1500)], 1000, 400).count).toBe(1);
});
