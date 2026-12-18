import type { DeliveryOrder } from '@/services/types/api.types';

const addressKey = (a: string | null | undefined) => String(a || '').trim().toLowerCase().replace(/\s+/g, ' ');

/** A hostel handover point: two or more live orders in the area share this address (v2 A5). Call is hidden there. */
export function isHostelStop(order: Pick<DeliveryOrder, 'customer_address'>, orders: Pick<DeliveryOrder, 'customer_address' | 'status'>[]): boolean {
  const key = addressKey(order.customer_address);
  if (!key) return false;
  return orders.filter((o) => o.status !== 'cancelled' && addressKey(o.customer_address) === key).length >= 2;
}
