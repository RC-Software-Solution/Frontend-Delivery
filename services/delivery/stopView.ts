import type { DeliveryOrder } from '../types/api.types';
import { DEPENDENCY_REFUSED, type QueueItem } from './actionQueue';
import { matchesSearch, statusGroup } from './orderView';

// v2 A4: no O/0 or I/1/L confusion on a label or a screen.
const LOOK_ALIKE: Record<string, string> = { '0': 'D', O: 'D', '1': 'T', I: 'T', L: 'T' };

/** The kitchen label prints the same text (spec §6.8, v2 A4): last four, upper-case, look-alikes mapped. */
export function shortRef(orderId: string): string {
  const tail = String(orderId || '').replace(/[^a-z0-9]/gi, '').slice(-4).toUpperCase();
  return `#${tail.replace(/[01OIL]/g, (c) => LOOK_ALIKE[c])}`;
}

export function phoneEnding(phone: string): string | null {
  const digits = String(phone || '').replace(/\D/g, '');
  return digits.length >= 4 ? digits.slice(-4) : null;
}

export const nameKey = (name: string) => String(name || '').trim().toLowerCase().replace(/\s+/g, ' ');

export function duplicateNameKeys(orders: DeliveryOrder[]): Set<string> {
  const seen = new Map<string, number>();
  for (const o of orders) {
    if (o.status === 'cancelled') continue;
    const k = nameKey(o.customer_name);
    if (k) seen.set(k, (seen.get(k) ?? 0) + 1);
  }
  return new Set([...seen].filter(([, n]) => n > 1).map(([k]) => k));
}

/** One hostel's orders sit together; orders without an address go last. */
export function groupByAddress(orders: DeliveryOrder[]): { address: string | null; orders: DeliveryOrder[] }[] {
  const groups = new Map<string | null, DeliveryOrder[]>();
  for (const o of orders) {
    const a = o.customer_address?.trim() || null;
    groups.set(a, [...(groups.get(a) ?? []), o]);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => (a === null ? 1 : b === null ? -1 : a.localeCompare(b)))
    .map(([address, list]) => ({ address, orders: [...list].sort((x, y) => x.customer_name.localeCompare(y.customer_name)) }));
}

export function matchesStop(o: DeliveryOrder, query: string): boolean {
  const q = query.trim().replace(/^#/, '').toLowerCase();
  if (!q) return true;
  return shortRef(o.order_id).slice(1).toLowerCase().includes(q) || matchesSearch(o, q);
}

export const canHandOver = (o: Pick<DeliveryOrder, 'status'>) => o.status === 'delivering';

export type MoreAction = 'mark_paid' | 'mark_unpaid';

/** The server accepts any payment change, so a mistaken payment can always be corrected. */
export function moreActions(o: Pick<DeliveryOrder, 'status' | 'payment_status'>): MoreAction[] {
  if (o.status === 'cancelled') return [];
  if (o.payment_status === 'pending') return ['mark_paid', 'mark_unpaid'];
  if (o.payment_status === 'paid') return ['mark_unpaid'];
  if (o.payment_status === 'unpaid') return ['mark_paid'];
  return [];
}

export function chipFor(o: Pick<DeliveryOrder, 'status'>): 'waiting' | 'on_the_way' | 'delivered' | 'failed' | 'cancelled' {
  if (o.status === 'delivering') return 'on_the_way';
  const g = statusGroup(o.status);
  return g === 'to_deliver' ? 'waiting' : g;
}

export type ShownOrder = DeliveryOrder & { queue?: 'waiting' | 'refused'; queueError?: string; queueIds: string[] };

const applyAction = (shown: ShownOrder, a: QueueItem['action']) => {
  if (a.kind === 'delivered') shown.status = 'delivered';
  if (a.kind === 'failed') { shown.status = 'delivery_failed'; shown.failure_reason = a.reason; }
  if (a.kind === 'paid') shown.payment_status = 'paid';
  if (a.kind === 'unpaid') shown.payment_status = 'unpaid';
};

/**
 * Orders as the driver should see them: waiting actions already applied, refusals flagged.
 * `sent` are items the server accepted since the orders were loaded: applied too, without a queue mark,
 * so a card does not flash back to its old status until the next load arrives.
 */
export function overlayQueue(orders: DeliveryOrder[], items: QueueItem[], sent: QueueItem[] = []): ShownOrder[] {
  return orders.map((o) => {
    const mine = items.filter((i) => i.orderId === o.order_id);
    const shown: ShownOrder = { ...o, queueIds: mine.map((i) => i.id) };
    for (const i of sent) if (i.orderId === o.order_id) applyAction(shown, i.action);
    for (const i of mine) {
      if (i.state === 'refused') {
        shown.queue = 'refused';
        // Show the server's reason, not the follow-on "Delivery was not sent" of a dependent payment
        if (!shown.queueError || shown.queueError === DEPENDENCY_REFUSED) shown.queueError = i.error;
        continue;
      }
      if (!shown.queue) shown.queue = 'waiting';
      applyAction(shown, i.action);
    }
    return shown;
  });
}
