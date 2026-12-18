import type { DeliveryOrder } from '../../types/api.types';
import type { QueueItem } from '../actionQueue';
import { canHandOver, chipFor, duplicateNameKeys, groupByAddress, matchesStop, moreActions, nameKey, overlayQueue, phoneEnding, shortRef } from '../stopView';

const order = (over: Partial<DeliveryOrder>): DeliveryOrder => ({
  order_id: 'ORD-1792999353509-9f6o7l', customer_id: 'c', customer_name: 'Kasun', customer_phone: '0771234567',
  customer_address: 'Hostel A', area_id: 3, meal_time: 'lunch', target_date: '2026-10-29', total_price: 450,
  payment_status: 'pending', status: 'delivering', failure_reason: null, created_at: '', items: [], ...over,
});
const item = (over: Partial<QueueItem>): QueueItem => ({
  id: 'q1', orderId: 'ORD-1792999353509-9f6o7l', action: { kind: 'delivered' }, createdAt: 1, sendAfter: 1, state: 'waiting', ...over,
});

it('shortRef is the last four letters or digits, upper-case, look-alikes mapped, with #', () => {
  expect(shortRef('ORD-1792999353509-9f6o7l')).toBe('#6D7T'); // v2 A4: O,0 -> D; 1,I,L -> T
  expect(shortRef('ab')).toBe('#AB');
  expect(shortRef('x-10il')).toBe('#TDTT');
  expect(shortRef('')).toBe('#');
});

it('phoneEnding keeps the last four digits only', () => {
  expect(phoneEnding('077 123-4567')).toBe('4567');
  expect(phoneEnding('12')).toBeNull();
  expect(phoneEnding('')).toBeNull();
});

it('duplicate names ignore case and extra spaces, and skip cancelled orders', () => {
  const list = [
    order({ order_id: 'A', customer_name: 'Kasun Perera' }),
    order({ order_id: 'B', customer_name: '  kasun   perera ' }),
    order({ order_id: 'C', customer_name: 'Nimal' }),
    order({ order_id: 'D', customer_name: 'Nimal', status: 'cancelled' }),
  ];
  const dups = duplicateNameKeys(list);
  expect(dups.has(nameKey('Kasun Perera'))).toBe(true);
  expect(dups.has(nameKey('Nimal'))).toBe(false);
});

it('groups by address (no address last), names sorted inside a group', () => {
  const groups = groupByAddress([
    order({ order_id: '1', customer_address: 'Hostel B', customer_name: 'Zara' }),
    order({ order_id: '2', customer_address: '', customer_name: 'Amal' }),
    order({ order_id: '3', customer_address: 'Hostel A', customer_name: 'Saman' }),
    order({ order_id: '4', customer_address: 'Hostel A', customer_name: 'Ama' }),
  ]);
  expect(groups.map((g) => g.address)).toEqual(['Hostel A', 'Hostel B', null]);
  expect(groups[0].orders.map((o) => o.order_id)).toEqual(['4', '3']);
});

it('search matches the short reference with or without #, plus the old fields', () => {
  const o = order({});
  expect(matchesStop(o, '6d7t')).toBe(true);
  expect(matchesStop(o, '#6D7T')).toBe(true);
  expect(matchesStop(o, 'kas')).toBe(true);
  expect(matchesStop(o, '4567')).toBe(true);
  expect(matchesStop(o, 'zzz')).toBe(false);
});

it('hand-over only while on the way; More offers the payment moves the server allows', () => {
  expect(canHandOver(order({ status: 'delivering' }))).toBe(true);
  expect(canHandOver(order({ status: 'pending' }))).toBe(false);
  expect(moreActions(order({ payment_status: 'pending' }))).toEqual(['mark_paid', 'mark_unpaid']);
  expect(moreActions(order({ status: 'completed', payment_status: 'paid' }))).toEqual(['mark_unpaid']);
  expect(moreActions(order({ status: 'delivered', payment_status: 'unpaid' }))).toEqual(['mark_paid']);
  expect(moreActions(order({ status: 'cancelled' }))).toEqual([]);
  expect(moreActions(order({ payment_status: 'ignored' }))).toEqual([]);
});

it('chips', () => {
  expect(chipFor(order({ status: 'preparing' }))).toBe('waiting');
  expect(chipFor(order({ status: 'delivering' }))).toBe('on_the_way');
  expect(chipFor(order({ status: 'completed' }))).toBe('delivered');
  expect(chipFor(order({ status: 'delivery_failed' }))).toBe('failed');
});

it('waiting actions show as already done and are marked; refused ones carry the message', () => {
  const [shown] = overlayQueue([order({})], [
    item({ id: 'q1', action: { kind: 'delivered' } }),
    item({ id: 'q2', action: { kind: 'paid' } }),
  ]);
  expect(shown.status).toBe('delivered');
  expect(shown.payment_status).toBe('paid');
  expect(shown.queue).toBe('waiting');
  expect(shown.queueIds).toEqual(['q1', 'q2']);

  const [failed] = overlayQueue([order({})], [item({ action: { kind: 'failed', reason: 'Wrong address' } })]);
  expect(failed.status).toBe('delivery_failed');
  expect(failed.failure_reason).toBe('Wrong address');

  const [refused] = overlayQueue([order({})], [item({ state: 'refused', error: 'Cannot change status from delivered to delivered' })]);
  expect(refused.status).toBe('delivering');
  expect(refused.queue).toBe('refused');
  expect(refused.queueError).toBe('Cannot change status from delivered to delivered');

  const [untouched] = overlayQueue([order({ order_id: 'other' })], [item({})]);
  expect(untouched.queue).toBeUndefined();
  expect(untouched.queueIds).toEqual([]);
});

it('items the server accepted since the last load stay applied, without a queue mark', () => {
  const [shown] = overlayQueue([order({})], [], [item({ action: { kind: 'delivered' } }), item({ id: 'q2', action: { kind: 'paid' } })]);
  expect(shown.status).toBe('delivered');
  expect(shown.payment_status).toBe('paid');
  expect(shown.queue).toBeUndefined();
});

it('a refused card shows the server reason, not the follow-on "Delivery was not sent"', () => {
  const [shown] = overlayQueue([order({})], [
    item({ id: 'q1', state: 'refused', error: 'Order cancelled' }),
    item({ id: 'q2', action: { kind: 'paid' }, state: 'refused', error: 'Delivery was not sent' }),
  ]);
  expect(shown.queueError).toBe('Order cancelled');
  expect(shown.queueIds).toEqual(['q1', 'q2']);
});
