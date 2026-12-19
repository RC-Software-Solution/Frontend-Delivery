import { AppState } from 'react-native';

/**
 * Runs `check` now and again whenever the app returns to the foreground, at most once per `everyMs`.
 * When `check` answers false (it could not finish: offline, or the queue was busy) the next return
 * to the foreground tries again without waiting. Returns the function that stops it.
 */
export function onLaunchAndForeground(check: () => Promise<boolean>, everyMs: number, now: () => number = Date.now): () => void {
  let doneAt = -Infinity;
  let running = false;
  const run = async () => {
    if (running || now() - doneAt < everyMs) return;
    running = true;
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
