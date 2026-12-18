import AsyncStorage from '@react-native-async-storage/async-storage';

export type QueuedAction = { kind: 'delivered' } | { kind: 'failed'; reason: string } | { kind: 'paid' } | { kind: 'unpaid' };

export interface QueueItem {
  id: string;
  orderId: string;
  action: QueuedAction;
  createdAt: number;
  sendAfter: number;
  state: 'waiting' | 'refused';
  error?: string;
  /** v2 A2: the Delivered item this payment item depends on */
  dependsOn?: string;
  /** Items queued by one call (one handover) share a batch; Undo removes the whole batch. */
  batch?: string;
}

export interface FlushResult {
  sent: number;
  refused: number;
  stopped: boolean;
  /** v2 A1: the server answered 401; the queue is paused until the driver signs in again. */
  authRequired?: true;
}

/** Shown on a payment item whose Delivered item was refused (v2 A2). */
export const DEPENDENCY_REFUSED = 'Delivery was not sent';

const PREFIX = 'rc_action_queue';
// v2 A3: one queue per driver, so a second driver on this phone never sends the first driver's items.
let userId: string | null = null;
let items: QueueItem[] | null = null;
let counter = 0;
let running: Promise<FlushResult> | null = null;
const listeners = new Set<(items: QueueItem[]) => void>();
const authListeners = new Set<() => void>();
const sentListeners = new Set<(item: QueueItem) => void>();

const keyFor = (user: string) => `${PREFIX}:${user}`;

/** Which driver's queue is active. Call with the signed-in user's id, and null after log out. */
export async function setQueueUser(id: string | number | null | undefined): Promise<void> {
  const next = id === null || id === undefined || id === '' ? null : String(id);
  if (next === userId && items !== null) return;
  userId = next;
  items = null;
  const list = await load();
  for (const l of listeners) l(list);
}

export const queueUser = () => userId;

async function load(): Promise<QueueItem[]> {
  if (items === null) {
    if (userId === null) return [];
    const user = userId;
    let list: QueueItem[];
    try {
      const raw = JSON.parse((await AsyncStorage.getItem(keyFor(user))) ?? '[]');
      list = Array.isArray(raw) ? raw : [];
    } catch {
      list = [];
    }
    // The user may have changed while storage was read
    if (user !== userId) return [];
    items = list;
  }
  return items;
}

async function save(next: QueueItem[], user: string | null = userId): Promise<void> {
  if (user === null || user !== userId) return;
  items = next;
  await AsyncStorage.setItem(keyFor(user), JSON.stringify(next));
  for (const l of listeners) l(next);
}

export async function getQueue(): Promise<QueueItem[]> {
  return [...(await load())];
}

export function subscribe(listener: (items: QueueItem[]) => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

/** Called when a send is answered with 401 (v2 A1). */
export function onAuthRequired(listener: () => void): () => void {
  authListeners.add(listener);
  return () => { authListeners.delete(listener); };
}

/** Called for each item the server accepted, so a screen can keep showing it until its next load. */
export function onSent(listener: (item: QueueItem) => void): () => void {
  sentListeners.add(listener);
  return () => { sentListeners.delete(listener); };
}

export const waitingCount = (list: Pick<QueueItem, 'state'>[]) => list.filter((i) => i.state === 'waiting').length;

/** Queue one handover or correction. A payment queued after Delivered in the same call depends on it. */
export async function enqueue(orderId: string, actions: QueuedAction[], opts: { delayMs?: number; now?: number } = {}): Promise<QueueItem[]> {
  if (userId === null) throw new Error('No signed-in driver');
  const now = opts.now ?? Date.now();
  const batch = `${now}-${++counter}`;
  let deliveredId: string | undefined;
  const added: QueueItem[] = actions.map((action) => {
    const id = `${now}-${++counter}`;
    const item: QueueItem = {
      id,
      orderId,
      action,
      createdAt: now,
      sendAfter: now + (opts.delayMs ?? 0),
      state: 'waiting',
      batch,
    };
    if ((action.kind === 'paid' || action.kind === 'unpaid') && deliveredId) item.dependsOn = deliveredId;
    if (action.kind === 'delivered') deliveredId = id;
    return item;
  });
  await save([...(await load()), ...added]);
  return added;
}

/** Removes waiting items only (an item already refused stays until dismissed). */
export async function undo(ids: string[]): Promise<void> {
  await save((await load()).filter((i) => !(ids.includes(i.id) && i.state === 'waiting')));
}

/** Removes a refused item. */
export async function dismiss(id: string): Promise<void> {
  await save((await load()).filter((i) => !(i.id === id && i.state === 'refused')));
}

// A lost response can make a retry hit "already done": the order is then in the target status.
const DONE_FROM: Partial<Record<QueuedAction['kind'], string[]>> = {
  delivered: ['delivered', 'completed'],
  failed: ['delivery_failed'],
};
const alreadyApplied = (item: QueueItem, e: any) => e?.status === 409 && (DONE_FROM[item.action.kind] ?? []).includes(e?.details?.from);
// v2 A1: no response, 408, 429 and 5xx are retried later; 401 pauses until the driver signs in again.
const keepForLater = (e: any) => !e?.status || e.status === 408 || e.status === 429 || e.status >= 500;

export function flush(send: (item: QueueItem) => Promise<unknown>, now: number = Date.now()): Promise<FlushResult> {
  if (running) return running;
  running = (async () => {
    const result: FlushResult = { sent: 0, refused: 0, stopped: false };
    const user = userId;
    if (user === null) return result;
    for (const item of await getQueue()) {
      if (userId !== user) break;
      if (item.state !== 'waiting' || item.sendAfter > now) continue;
      const current = await load();
      // Undo may have removed it while an earlier item was sending
      if (!current.some((i) => i.id === item.id)) continue;
      // v2 A2: a payment never goes out after its Delivered item was refused
      const parent = item.dependsOn ? current.find((i) => i.id === item.dependsOn) : undefined;
      if (parent?.state === 'refused') {
        result.refused++;
        await save(current.map((i) => (i.id === item.id ? { ...i, state: 'refused', error: DEPENDENCY_REFUSED } : i)), user);
        continue;
      }
      try {
        await send(item);
        result.sent++;
        for (const l of sentListeners) l(item);
        await save((await load()).filter((i) => i.id !== item.id), user);
      } catch (e: any) {
        if (alreadyApplied(item, e)) {
          result.sent++;
          for (const l of sentListeners) l(item);
          await save((await load()).filter((i) => i.id !== item.id), user);
        } else if (e?.status === 401) {
          result.stopped = true;
          result.authRequired = true;
          for (const l of authListeners) l();
          break;
        } else if (keepForLater(e)) {
          result.stopped = true;
          break;
        } else {
          result.refused++;
          const message = e?.message ?? String(e);
          await save((await load()).map((i) => (i.id === item.id ? { ...i, state: 'refused', error: message } : i)), user);
        }
      }
    }
    return result;
  })().finally(() => { running = null; });
  return running;
}

/** Tests only: forget the in-memory state, as a fresh JS context would. Keeps the current user. */
export function _resetQueueForTests(user: string | null = 'test-user'): void {
  userId = user;
  items = null;
  running = null;
  listeners.clear();
  authListeners.clear();
  sentListeners.clear();
}
