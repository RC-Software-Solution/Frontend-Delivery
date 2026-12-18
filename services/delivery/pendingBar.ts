import type { QueueItem } from './actionQueue';

export interface PendingBar {
  /** Handovers still inside their undo window */
  count: number;
  secondsLeft: number;
  /** Every item of the newest pending handover: Undo removes them together */
  lastIds: string[];
  lastOrderId: string | null;
}

/** The one-tap style's shared Undo bar (v2 D4). */
export function pendingBar(items: QueueItem[], now: number, graceMs = 0): PendingBar {
  // An item within graceMs of its send is no longer offered for Undo
  const open = items.filter((i) => i.state === 'waiting' && i.sendAfter - graceMs > now);
  if (open.length === 0) return { count: 0, secondsLeft: 0, lastIds: [], lastOrderId: null };
  const batchOf = (i: QueueItem) => i.batch ?? i.id;
  const last = open.reduce((a, b) => (b.createdAt >= a.createdAt ? b : a));
  const end = Math.max(...open.map((i) => i.sendAfter));
  return {
    count: new Set(open.map(batchOf)).size,
    secondsLeft: Math.ceil((end - now) / 1000),
    lastIds: open.filter((i) => batchOf(i) === batchOf(last)).map((i) => i.id),
    lastOrderId: last.orderId,
  };
}
