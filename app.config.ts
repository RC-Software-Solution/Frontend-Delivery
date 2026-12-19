import type { ConfigContext, ExpoConfig } from 'expo/config';

// One-time setup (needs the client's Expo account): `eas init` prints the project id. Put it in
// app.json under expo.extra.eas.projectId, or set EAS_PROJECT_ID. See docs/RELEASE.md.
const EAS_PROJECT_ID_PLACEHOLDER = 'REPLACE_WITH_EAS_PROJECT_ID';

// A tester or store build must never be bundled against a missing or plaintext API URL.
// EAS sets EAS_BUILD_PROFILE (and the profile's env from eas.json) while it evaluates this file.
export default ({ config }: ConfigContext): ExpoConfig => {
  const profile = process.env.EAS_BUILD_PROFILE;
  const url = process.env.EXPO_PUBLIC_API_URL ?? '';
  if (profile && !url.startsWith('https://')) {
    throw new Error(`EAS profile "${profile}" needs EXPO_PUBLIC_API_URL to be an https:// URL (got "${url}")`);
  }

  const projectId: string = config.extra?.eas?.projectId ?? process.env.EAS_PROJECT_ID ?? EAS_PROJECT_ID_PLACEHOLDER;
  // A store build without a real project id could never receive a fix over the air.
  if (profile && projectId === EAS_PROJECT_ID_PLACEHOLDER) {
    throw new Error(`EAS profile "${profile}" needs the EAS project id (run \`eas init\`, see docs/RELEASE.md)`);
  }

  return {
    ...config,
    // M6: an update only reaches builds with the same `version`. Bump `version` in app.json for every
    // store build; that is also the version the minimum-version check (M7) compares.
    runtimeVersion: { policy: 'appVersion' },
    updates: {
      url: `https://u.expo.dev/${projectId}`,
      // The app checks and downloads in JS (services/updates/otaUpdates.ts), only while no driver
      // update is waiting to send. Start-up never waits for the network: the newest downloaded update
      // runs on the next cold start.
      checkAutomatically: 'NEVER',
      fallbackToCacheTimeout: 0,
    },
    // Only a real id goes into extra (the placeholder would confuse EAS and expo-notifications).
    ...(projectId !== EAS_PROJECT_ID_PLACEHOLDER ? { extra: { ...config.extra, eas: { ...config.extra?.eas, projectId } } } : null),
  } as ExpoConfig;
};
