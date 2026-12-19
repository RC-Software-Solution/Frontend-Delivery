import { isBelow, parseVersion } from './semver';

/** GET {API}/api/users/app-version?app=delivery&platform=ios|android (public, go-live M7). */
export interface AppVersionInfo {
  app: string;
  platform: string;
  min_version: string;
  latest_version: string;
  update_url: string;
}

export type Gate =
  | { kind: 'ok' }
  /** Below min_version: new work is blocked until the driver updates. */
  | { kind: 'required'; updateUrl: string | null }
  /** Below latest_version only: a note the driver can dismiss. */
  | { kind: 'available'; latest: string; updateUrl: string | null };

export const TIMEOUT_MS = 5000;

// Store links only; anything else from the server is not opened.
const safeUrl = (u: unknown): string | null =>
  typeof u === 'string' && /^(https:\/\/|itms-apps:\/\/|market:\/\/)\S+$/.test(u.trim()) ? u.trim() : null;

/**
 * What the app should show. Fails open: an unknown installed version, or a server answer without a
 * usable min_version, never blocks. A min of 0.0.0 never blocks.
 */
export function decideGate(installed: string | null | undefined, info: Partial<AppVersionInfo> | null): Gate {
  if (!info || !parseVersion(installed)) return { kind: 'ok' };
  const updateUrl = safeUrl(info.update_url);
  if (isBelow(installed, info.min_version)) return { kind: 'required', updateUrl };
  if (isBelow(installed, info.latest_version)) return { kind: 'available', latest: String(info.latest_version), updateUrl };
  return { kind: 'ok' };
}

/**
 * Asks the server which versions it still supports. Answers null on any failure (offline, timeout,
 * a non-2xx answer, a body that isn't JSON): the caller then lets the driver work.
 */
export async function fetchAppVersion(
  baseUrl: string,
  platform: 'ios' | 'android',
  { timeoutMs = TIMEOUT_MS, fetchImpl = fetch }: { timeoutMs?: number; fetchImpl?: typeof fetch } = {},
): Promise<Partial<AppVersionInfo> | null> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  // The race also covers a fetch that ignores the abort signal.
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => { controller.abort(); reject(new Error('timeout')); }, timeoutMs);
  });
  try {
    // Plain fetch, not the API client: the route is public, so no token, refresh or 401 handling.
    const ask = async () => {
      const res = await fetchImpl(`${baseUrl}/users/app-version?app=delivery&platform=${platform}`, {
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      });
      if (!res.ok) return null;
      const body = await res.json();
      return body && typeof body === 'object' ? (body as Partial<AppVersionInfo>) : null;
    };
    return await Promise.race([ask(), timeout]);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
