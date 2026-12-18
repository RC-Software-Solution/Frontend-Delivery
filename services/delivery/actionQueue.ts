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
let lock: Promise<unknown> = Promise.resolve();
let paused = false;
let rerun = false;
const inFlight = new Set<string>();

const keyFor = (user: string) => `${PREFIX}:${user}`;

/**
 * Which driver's queue is active. Call with the signed-in user's id, and null after log out.
 * Signing in (again) also lifts a 401 pause.
 */
export async function setQueueUser(id: string | number | null | undefined): Promise<void> {
  const next = id === null || id === undefined || id === '' ? null : String(id);
  paused = false;
  if (next === userId && items !== null) return;
  userId = next;
  items = null;
  const list = await load();
  for (const l of listeners) l(list);
}

export const queueUser = () => userId;
/** True after a 401 until the driver signs in again (v2 A1). */
export const queuePaused = () => paused;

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

/**
 * Every change to the queue is a read-modify-write run one at a time, so two changes started in the
 * same tick (Dismiss on two items, a handover queued during a send) never overwrite each other.
 */
function update<T>(change: (list: QueueItem[]) => { next: QueueItem[]; result: T }, user: string | null = userId): Promise<T | undefined> {
  const run = lock.then(async () => {
    if (user === null || user !== userId) return undefined;
    const current = await load();
    const { next, result } = change(current);
    if (user !== userId) return undefined;
    if (next === current) return result; // nothing changed: no write, no notification
    items = next;
    await AsyncStorage.setItem(keyFor(user), JSON.stringify(next));
    for (const l of listeners) l(next);
    return result;
  });
  lock = run.catch(() => undefined);
  return run;
}

export async function getQueue(): Promise<QueueItem[]> {
  await lock;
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
  await update((list) => ({ next: [...list, ...added], result: undefined }));
  return added;
}

/**
 * Takes back a handover. All or nothing: when any of its items is being sent or already went out,
 * nothing is removed and the answer is false, so Delivered is never sent without its payment.
 */
export async function undo(ids: string[]): Promise<boolean> {
  const done = await update((list) => {
    const present = list.filter((i) => ids.includes(i.id) && i.state === 'waiting');
    const ok = present.length === ids.length && !ids.some((id) => inFlight.has(id));
    return ok ? { next: list.filter((i) => !ids.includes(i.id)), result: true } : { next: list, result: false };
  });
  return done === true;
}

/** Removes refused items (one card can hold two: Delivered and its payment). */
export async function dismiss(ids: string | string[]): Promise<void> {
  const all = Array.isArray(ids) ? ids : [ids];
  await update((list) => ({ next: list.filter((i) => !(all.includes(i.id) && i.state === 'refused')), result: undefined }));
}

// A lost response can make a retry hit "already done": the order is then in the target status.
const DONE_FROM: Partial<Record<QueuedAction['kind'], string[]>> = {
  delivered: ['delivered', 'completed'],
  failed: ['delivery_failed'],
};
const alreadyApplied = (item: QueueItem, e: any) => e?.status === 409 && (DONE_FROM[item.action.kind] ?? []).includes(e?.details?.from);
// v2 A1: no response, 408, 429 and 5xx are retried later; 401 pauses until the driver signs in again.
const keepForLater = (e: any) => !e?.status || e.status === 408 || e.status === 429 || e.status >= 500;

const remove = (id: string) => (list: QueueItem[]) => ({ next: list.filter((i) => i.id !== id), result: undefined });

async function pass(send: (item: QueueItem) => Promise<unknown>, now: number, result: FlushResult): Promise<void> {
  const user = userId;
  if (user === null) return;
  for (const item of await getQueue()) {
    if (userId !== user || paused) return;
    if (item.state !== 'waiting' || item.sendAfter > now) continue;
    // Claim the item, unless Undo removed it while an earlier item was sending
    const claimed = await update((list) => {
      const here = list.find((i) => i.id === item.id && i.state === 'waiting');
      if (!here) return { next: list, result: 'gone' as const };
      // v2 A2: a payment never goes out after its Delivered item was refused
      const parent = item.dependsOn ? list.find((i) => i.id === item.dependsOn) : undefined;
      if (parent?.state === 'refused') {
        return { next: list.map((i) => (i.id === item.id ? { ...i, state: 'refused' as const, error: DEPENDENCY_REFUSED } : i)), result: 'refused' as const };
      }
      inFlight.add(item.id);
      return { next: list, result: 'send' as const };
    }, user);
    if (claimed === 'refused') result.refused++;
    if (claimed !== 'send') continue;
    try {
      await send(item);
      result.sent++;
      for (const l of sentListeners) l(item);
      await update(remove(item.id), user);
    } catch (e: any) {
      if (alreadyApplied(item, e)) {
        result.sent++;
        for (const l of sentListeners) l(item);
        await update(remove(item.id), user);
      } else if (e?.status === 401) {
        result.stopped = true;
        result.authRequired = true;
        paused = true;
        for (const l of authListeners) l();
        return;
      } else if (keepForLater(e)) {
        result.stopped = true;
        return;
      } else {
        result.refused++;
        const message = e?.message ?? String(e);
        await update((list) => ({ next: list.map((i) => (i.id === item.id ? { ...i, state: 'refused' as const, error: message } : i)), result: undefined }), user);
      }
    } finally {
      inFlight.delete(item.id);
    }
  }
}

/**
 * Sends every due item in order, one at a time. A second call while a run is going returns the same
 * run, which then makes one more pass so an item queued meanwhile is not left for the 15 s retry.
 * Nothing is sent while a 401 pause holds (v2 A1).
 */
export function flush(send: (item: QueueItem) => Promise<unknown>, now?: number): Promise<FlushResult> {
  if (running) {
    rerun = true;
    return running;
  }
  running = (async () => {
    const result: FlushResult = { sent: 0, refused: 0, stopped: false };
    do {
      rerun = false;
      if (paused) {
        result.stopped = true;
        result.authRequired = true;
        break;
      }
      await pass(send, now ?? Date.now(), result);
    } while (rerun && !result.stopped);
    return result;
  })().finally(() => { running = null; });
  return running;
}

/** Tests only: forget the in-memory state, as a fresh JS context would. Keeps the current user. */
export function _resetQueueForTests(user: string | null = 'test-user'): void {
  userId = user;
  items = null;
  running = null;
  paused = false;
  rerun = false;
  lock = Promise.resolve();
  inFlight.clear();
  listeners.clear();
  authListeners.clear();
  sentListeners.clear();
}
