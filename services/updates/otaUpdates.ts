import { getQueue, waitingCount } from '@/services/delivery/actionQueue';

/** The parts of expo-updates this module uses, so tests can pass a fake. */
export interface UpdatesApi {
  isEnabled: boolean;
  checkForUpdateAsync(): Promise<{ isAvailable: boolean }>;
  fetchUpdateAsync(): Promise<{ isNew: boolean }>;
}

export type OtaResult = 'disabled' | 'busy' | 'none' | 'downloaded' | 'error';

/**
 * True when no driver update is waiting to send. A refused item stays on its card but is never sent
 * again, so it does not hold an update back.
 */
export async function queueIsIdle(): Promise<boolean> {
  return waitingCount(await getQueue()) === 0;
}

/**
 * M6: looks for a JavaScript update and downloads it. It never reloads the app: expo-updates runs the
 * downloaded update on the next cold start, when no handover can be open.
 *
 * It does nothing while a driver update waits in the action queue, and checks again just before the
 * download, so a new bundle is only staged while the queue is empty. The queue is persisted, so an
 * update must still read and send items an older bundle stored (docs/RELEASE.md).
 */
export async function downloadUpdateIfIdle(updates: UpdatesApi, isIdle: () => Promise<boolean> = queueIsIdle): Promise<OtaResult> {
  if (!updates.isEnabled) return 'disabled';
  try {
    if (!(await isIdle())) return 'busy';
    const check = await updates.checkForUpdateAsync();
    if (!check.isAvailable) return 'none';
    if (!(await isIdle())) return 'busy';
    const fetched = await updates.fetchUpdateAsync();
    return fetched.isNew ? 'downloaded' : 'none';
  } catch {
    // Offline, EAS down, or a bad manifest: the installed bundle keeps running.
    return 'error';
  }
}
