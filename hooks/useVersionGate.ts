import Constants from 'expo-constants';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { Gate, decideGate, fetchAppVersion } from '@/services/appVersion/versionGate';
import { API_CONFIG } from '@/services/config/api.config';
import { onLaunchAndForeground } from '@/services/updates/foregroundChecks';

export const VERSION_CHECK_EVERY_MS = 3 * 60 * 60 * 1000;

// With the appVersion runtime policy (app.config.ts) an over-the-air update always carries the
// installed store build's `version`, so this is the native version the store would replace.
export const installedVersion = () => Constants.expoConfig?.version ?? null;

/** M7: asks on launch and on return to the foreground (at most every 3 h) whether this version is still supported. */
export function useVersionGate(): Gate {
  const [gate, setGate] = useState<Gate>({ kind: 'ok' });
  useEffect(() => {
    if (Platform.OS !== 'ios' && Platform.OS !== 'android') return;
    const platform = Platform.OS;
    let alive = true;
    const stop = onLaunchAndForeground(async () => {
      const info = await fetchAppVersion(API_CONFIG.BASE_URLS.USER_SERVICE, platform);
      // Fail open: no answer keeps whatever was decided last (ok, unless an earlier answer said otherwise)
      if (!info) return false;
      if (alive) setGate(decideGate(installedVersion(), info));
      return true;
    }, VERSION_CHECK_EVERY_MS);
    return () => { alive = false; stop(); };
  }, []);
  return gate;
}
