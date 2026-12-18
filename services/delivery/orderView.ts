import type { DeliveryOrder, OrderStatus } from '../types/api.types';

export type StatusGroup = 'to_deliver' | 'delivered' | 'failed' | 'cancelled';
export type OrderFilter = 'to_deliver' | 'delivered' | 'failed' | 'all';

export function statusGroup(status: OrderStatus): StatusGroup {
  if (status === 'pending' || status === 'preparing' || status === 'delivering') return 'to_deliver';
  if (status === 'delivered' || status === 'completed') return 'delivered';
  if (status === 'delivery_failed') return 'failed';
  return 'cancelled';
}

export const parcelsOf = (o: Pick<DeliveryOrder, 'items'>) => o.items.reduce((n, item) => n + (item.quantity || 0), 0);

/** 2250 -> '2,250.00' (no Intl: older Android Hermes builds ship without it). Shown through t('common.amount'). */
export function formatAmount(amount: number): string {
  const [whole, cents] = Math.abs(Number(amount) || 0).toFixed(2).split('.');
  return `${amount < 0 ? '-' : ''}${whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}.${cents}`;
}

export function matchesSearch(o: DeliveryOrder, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const fields = [o.order_id, o.customer_name, o.customer_phone, o.customer_address, ...o.items.map((i) => i.food_name)];
  return fields.some((f) => String(f || '').toLowerCase().includes(q));
}

export const needsStart = (orders: DeliveryOrder[]) => orders.some((o) => o.status === 'pending' || o.status === 'preparing');

export interface DateGroup {
  date: string | null;
  label: string;
  orders: DeliveryOrder[];
  amount: number;
}

/** Unpaid orders by session date, newest first; orders without a date go last. */
export function groupByDate(orders: DeliveryOrder[], today: string): DateGroup[] {
  const byDate = new Map<string | null, DeliveryOrder[]>();
  for (const o of orders) byDate.set(o.target_date, [...(byDate.get(o.target_date) ?? []), o]);
  return [...byDate.entries()]
    .sort(([a], [b]) => (a === null ? 1 : b === null ? -1 : b.localeCompare(a)))
    .map(([date, list]) => ({
      date,
      label: date === null ? 'Undated' : date === today ? 'Today' : date,
      orders: list,
      amount: Math.round(list.reduce((n, o) => n + o.total_price, 0) * 100) / 100,
    }));
}

/** Today's date in Sri Lanka (UTC+05:30, no DST), matching the backend's colomboToday. */
export const colomboToday = (now = new Date()) => new Date(now.getTime() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);
