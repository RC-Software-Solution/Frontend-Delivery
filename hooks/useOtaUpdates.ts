import * as Updates from 'expo-updates';
import { useEffect } from 'react';
import { onLaunchAndForeground } from '@/services/updates/foregroundChecks';
import { downloadUpdateIfIdle } from '@/services/updates/otaUpdates';

const EVERY_MS = 3 * 60 * 60 * 1000;

/** Mounted once at the root (M6). Off in Expo Go and dev builds, where expo-updates is disabled. */
export function OtaUpdater(): null {
  useEffect(() => onLaunchAndForeground(async () => {
    const result = await downloadUpdateIfIdle(Updates);
    return result !== 'busy' && result !== 'error';
  }, EVERY_MS), []);
  return null;
}
