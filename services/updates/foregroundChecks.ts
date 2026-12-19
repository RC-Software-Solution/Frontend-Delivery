import { AppState } from 'react-native';

/**
 * Runs `check` now and again whenever the app returns to the foreground, at most once per `everyMs`.
 * When `check` answers false (it could not finish: offline, or the queue was busy) a return to the
 * foreground tries again after `retryMs`, so a driver switching apps while offline doesn't send a
 * request on every return. Returns the function that stops it.
 */
export function onLaunchAndForeground(
  check: () => Promise<boolean>,
  everyMs: number,
  now: () => number = Date.now,
  retryMs = 60_000,
): () => void {
  let doneAt = -Infinity;
  let triedAt = -Infinity;
  let running = false;
  const run = async () => {
    if (running || now() - doneAt < everyMs || now() - triedAt < retryMs) return;
    running = true;
    triedAt = now();
    try {
      if (await check()) doneAt = now();
    } catch {
      // a check never throws on purpose; treat it as not done
    } finally {
      running = false;
    }
  };
  run();
  const sub = AppState.addEventListener('change', (s) => { if (s === 'active') run(); });
  return () => sub.remove();
}
