import { DeliverySession, DriverSummary, ErrorUtils, deliveryService, locationService, menuApi } from '@/services';

export interface AreaRow { areaId: number; name: string; summary: DriverSummary | null; error?: string }
export interface Overview { sessions: DeliverySession[]; session: DeliverySession | null; rows: AreaRow[] }

/** The meal being delivered now: the latest one whose ordering has closed, else the open one. */
export function pickSession(sessions: DeliverySession[], chosenId?: number | null): DeliverySession | null {
  const chosen = sessions.find((x) => x.id === chosenId);
  if (chosen) return chosen;
  const closed = sessions.filter((x) => x.state === 'closed');
  if (closed.length) return closed[closed.length - 1];
  return sessions.find((x) => x.state === 'open') ?? sessions[0] ?? null;
}

export async function loadOverview(chosenId?: number | null): Promise<Overview> {
  const [sessions, areas] = await Promise.all([menuApi.getMyDeliverySessions(), locationService.getAreas()]);
  const session = pickSession(sessions, chosenId);
  if (!session) return { sessions, session: null, rows: [] };
  const names = new Map(areas.map((a) => [Number(a.area_id), a.area_name]));
  const rows = await Promise.all(
    session.mine.map(async (areaId): Promise<AreaRow> => {
      const name = names.get(areaId) ?? String(areaId);
      try {
        return { areaId, name, summary: await deliveryService.getSummary({ area_id: areaId, meal_time: session.meal_time }) };
      } catch (e) {
        return { areaId, name, summary: null, error: ErrorUtils.getErrorMessage(e) };
      }
    }),
  );
  return { sessions, session, rows };
}
