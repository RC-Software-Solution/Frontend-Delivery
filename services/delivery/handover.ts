import { hapticSuccess as buzz } from '@/services/haptics';
import { QueuedAction, enqueue } from './actionQueue';
import { sendNow } from './sendQueued';

/**
 * Queue a handover: Delivered, then the payment if one was given. Two-step sends at once;
 * one-tap waits `delayMs` (the Undo window) before it sends. Returns the queued ids.
 */
export async function handOver(orderId: string, payment: 'paid' | 'unpaid' | null, delayMs = 0, opts: { haptic?: boolean } = {}): Promise<string[]> {
  const actions: QueuedAction[] = [{ kind: 'delivered' }, ...(payment ? [{ kind: payment } as QueuedAction] : [])];
  const added = await enqueue(orderId, actions, { delayMs });
  if (opts.haptic !== false) buzz();
  if (delayMs > 0) setTimeout(() => { sendNow(); }, delayMs + 100);
  else sendNow();
  return added.map((i) => i.id);
}

/** Failed, with its reason, or a payment change: queued and sent at once. */
export async function queueAction(orderId: string, action: QueuedAction): Promise<void> {
  await enqueue(orderId, [action]);
  buzz();
  sendNow();
}
