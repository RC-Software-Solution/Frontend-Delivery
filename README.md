# RC Delivery (driver app)

Expo / React Native app (Expo SDK 58, expo-router) that RC delivery drivers use to pick their area and meal session, deliver orders and collect cash. See [OVERVIEW.md](OVERVIEW.md) for features and status.

## Run it against the dev backend

1. Start the backend dev stack (Backend repo): `docker compose -f docker/docker-compose.yml up -d`
2. `npm install`
3. `npx expo start`, then open it in Expo Go.

In dev builds each service is called on its own port of the machine running Metro (`services/config/api.config.ts`). The backend's Docker ports listen on `127.0.0.1` only, so for the **iOS simulator** start Metro with:

```bash
REACT_NATIVE_PACKAGER_HOSTNAME=127.0.0.1 npx expo start
```

A physical phone needs the backend reachable on your LAN IP. A dev build can also set `EXPO_PUBLIC_API_URL` to try a deployed API.

## Checks

```bash
npm test               # Jest unit and screen tests
npx tsc --noEmit       # types
npm run lint
```

## Release builds (EAS)

How to ship a fix over the air (`eas update`) versus a store build, the minimum-version check, and the one-time Expo account setup: [docs/RELEASE.md](docs/RELEASE.md).

- `eas.json` has two profiles: `preview` (internal testers, staging API `https://api-staging.rcdelivery.com/api`, update channel `preview`) and `production` (store, `https://api.rcdelivery.com/api`, channel `production`).
- Release builds use that single https base for every service; the API edge routes each path. They refuse to start without an https `EXPO_PUBLIC_API_URL`, and `app.config.ts` stops an EAS build that lacks one.
- Settings links to the privacy policy, terms and account-deletion page at `/privacy`, `/terms` and `/delete-account` on the same host (the backend's Caddy edge serves them). Set `EXPO_PUBLIC_WEB_URL` only if those pages move to another website. A dev build on local services has no host for them, so the links are hidden.
- Check a release bundle has no dev hosts or secrets in it:

  ```bash
  EXPO_PUBLIC_API_URL=https://api.rcdelivery.com/api npx expo export --platform android --output-dir dist
  npm run check-bundle -- dist https://api.rcdelivery.com/api
  ```

- Native projects are generated from `app.json` (Continuous Native Generation). `android/` and `ios/` are not committed; `npx expo prebuild` or EAS creates them.

## Security notes

- Access and refresh tokens are stored with `expo-secure-store` (iOS Keychain / Android Keystore). Tokens left in plain AsyncStorage by older builds are moved over on first launch, so drivers stay signed in after updating.
- Only non-secret data (the driver's profile and selected area) lives in AsyncStorage.
