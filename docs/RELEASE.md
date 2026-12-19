# Releasing the driver app

There are two ways to ship a change to drivers:

| | Over the air (`eas update`) | Store build (`eas build` + `eas submit`) |
|---|---|---|
| What it can change | JavaScript and assets only: screens, strings, logic, API calls | Anything, including native code |
| Store review | None | Yes (Apple: about a day; Google: hours to days) |
| When drivers get it | Downloaded on a launch or return to the app, applied on the next cold start | When they update from the store |
| Version | Same `version` as the installed build | Bump `version` in `app.json` |

**Rule of thumb:** if the change only touches `.ts`/`.tsx` files, `i18n/`, or images the JavaScript imports, ship it over the air. Anything else needs a store build:

- a new or upgraded package with native code (most `expo-*` and `react-native-*` packages), or an Expo SDK upgrade
- `app.json` / `app.config.ts` changes to name, icon, splash, permissions, plugins, bundle id or scheme
- `google-services.json`

If unsure, run `npx expo install --check` and look at `git diff package.json`: a new or changed dependency with an `ios/` or `android/` folder in `node_modules` is native.

## How updates reach drivers

- `app.config.ts` sets `runtimeVersion: { policy: 'appVersion' }`. An update reaches only builds with the same `version` (for example `1.0.0`). That is why every store build must bump `version`: otherwise a JavaScript update meant for the new build could reach older builds that lack its native code.
  - We chose `appVersion` over `fingerprint` because the minimum-version check (below) compares the same `version`, so there is one number to reason about. Fingerprints change with any native dependency drift and are not human-readable in a support call. The cost is that bumping `version` is a manual step: it is on the checklist below.
- `eas.json`: the `preview` build profile listens on the `preview` channel, `production` on `production`.
- The app looks for an update on launch and when it returns to the foreground (at most every 3 hours). It downloads only while the driver's offline action queue has nothing waiting to send, and it never reloads a running app. The new code runs on the next cold start, when no handover can be open. Start-up never waits for the network (`fallbackToCacheTimeout: 0`).
- Expo Go and dev builds ignore all of this.
- If an update crashes on start, expo-updates falls back to the last working version on that phone. Still roll it back (below).

### Keep updates compatible with the action queue

A driver can queue updates offline, close the app, and reopen it after an update was downloaded. The new code must then read and send what the old code stored:

- The storage key `rc_action_queue:<user id>` and the `QueueItem` shape in `services/delivery/actionQueue.ts`: only add optional fields, never rename or remove one.
- The backend calls `sendQueued` makes must keep working for items queued by the previous version.

If a change can't keep that, ship it as a store build with a new `version`, not over the air.

## Shipping an update over the air

Use the script, not a bare `eas update`:

```bash
npm run ota-update -- preview "Fix: unpaid total rounding"      # staging testers first
npm run ota-update -- production "Fix: unpaid total rounding"   # then drivers
```

It does three things, in this order:

1. Bundles iOS and Android into `dist-update/` with the profile's `EXPO_PUBLIC_API_URL` from `eas.json`. `eas update` does not read `eas.json`'s build `env`, and a release bundle without the URL stops at start-up: expo-updates would fall back to the previous version, but drivers would not get the fix.
2. Runs `scripts/check-bundle.mjs` on it: the URL is inlined, and no dev host or secret slipped in. It stops here if not.
3. Uploads exactly that bundle: `eas update --channel <profile> --environment <profile> --skip-bundler --input-dir dist-update`. `--environment` is required by eas-cli for Expo SDK 55 and later.

Add `--dry-run` to do steps 1 and 2 only (no Expo account needed). Extra arguments go to `eas update`, for example `--rollout-percentage 10`. Run the checks (`npm test`, `npx tsc --noEmit`, `npm run lint`) before publishing.

To try an update on a phone: install a `preview` build, publish to `preview`, then open the app, leave it, and open it again. Kill and reopen it to run the new code.

**Roll back** a bad update: `eas update:rollback` (choose the channel), or republish the last good one with `eas update:republish --group <group id>` (ids are in `eas update:list`).

## Shipping a store build

1. Bump `version` in `app.json` (for example `1.0.0` to `1.1.0`). Build numbers are managed by EAS (`appVersionSource: remote`, `autoIncrement`).
2. `eas build --profile production --platform all`
3. `eas submit --profile production --platform all`, then release in App Store Connect and Google Play Console.
4. When the release is live, raise the backend's `latest_version` so older builds see the "new version" note. Raise `min_version` only when old builds must stop (for example an API change they can't handle). See below.
5. Updates published before this build don't reach it (different `version`). Publish fixes for it to the same channel after it ships.

## Minimum version (M7)

On launch and on return to the foreground (at most every 3 hours) the app calls `GET /api/users/app-version?app=delivery&platform=ios|android`. The user service reads the values from its environment, per platform:

| Backend env | Effect in the app |
|---|---|
| `APP_MIN_VERSION_DELIVERY_IOS` / `_ANDROID` | Below it: a full screen asks the driver to update and blocks new work. Updates already in the queue keep sending. `0.0.0` (the default) never blocks. |
| `APP_LATEST_VERSION_DELIVERY_IOS` / `_ANDROID` | Below it: a note the driver can dismiss until the next launch |
| `APP_UPDATE_URL_DELIVERY_IOS` / `_ANDROID` | The store page the Update button opens (`https://`, `itms-apps://` or `market://` only) |

If the request fails or takes more than 5 seconds the app lets the driver work. The version compared is `version` from `app.json`, which over-the-air updates keep equal to the installed build's (see the runtime version above).

## One-time setup (needs the client's Expo account)

Not done yet; nothing above works until it is.

1. `npm install -g eas-cli`, then `eas login` with the account that will own the app.
2. `eas init` in this folder. Copy the project id it prints into `app.json` as `expo.extra.eas.projectId` (the dynamic `app.config.ts` can't be rewritten by the CLI). `app.config.ts` then points `updates.url` at `https://u.expo.dev/<project id>`; until then it holds a placeholder, and EAS builds refuse to start.
3. Build and install a new `preview` and `production` build. Builds made before this change have no expo-updates and never receive updates over the air.
4. The `preview` and `production` channels are created by the first build or update that names them. Check with `eas channel:list`.
5. Set the backend env values above, including the store URLs once the store listings exist.
