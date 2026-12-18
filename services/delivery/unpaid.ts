import { DeliveryOrder, deliveryService, locationService, menuApi } from '@/services';

export interface UnpaidList { orders: DeliveryOrder[]; areaNames: Map<number, string> }

/** Every unpaid order in every area the driver holds in any of today's sessions (spec §6.4). */
export async function loadUnpaid(): Promise<UnpaidList> {
  const [sessions, areas] = await Promise.all([menuApi.getMyDeliverySessions(), locationService.getAreas()]);
  const areaIds = [...new Set(sessions.flatMap((s) => s.mine))];
  const lists = await Promise.all(areaIds.map((id) => deliveryService.getUnpaidOrders(id)));
  return { orders: lists.flat(), areaNames: new Map(areas.map((a) => [Number(a.area_id), a.area_name])) };
}
