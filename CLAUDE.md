# RC driver app: notes for AI agents

The app drivers use to deliver orders and collect cash ("RC Delivery"). Expo SDK 58, expo-router, TypeScript, in English and Sinhala.

RC is a meal-ordering platform in Sri Lanka, paid cash on delivery. It spans four repos in the RC-Software-Solution org, usually cloned side by side in one `RC/` folder: `Backend`, `Admin`, `Frontend-Customer` and `Frontend-Delivery`.

**Read `../Backend/docs/HANDOVER.md` first** (the `Backend` repo is private). It has the current status, decisions, machine setup and open items for all four repos.

## Rules
- **This repo is public.** Never commit secrets, test logins, client documents or personal details. Those that belong in git go in `Backend`.
- One branch and one PR per piece of work, from `main`. Don't push or merge unless asked: the owner merges.
- Chats and agent memory don't survive a change of laptop or account. Commit plans and prototypes, and record decisions in `Backend/docs/HANDOVER.md`.

## Commands
```bash
npm ci
npx expo start --port 8082     # how the app reaches the Backend: HANDOVER.md, section 3
npx tsc --noEmit && npm run lint && npm test
```
There is no CI in this repo yet, so run all three before every PR.

## Good to know
- `OVERVIEW.md` describes the current screens. The design is in `docs/superpowers/specs/2026-10-29-driver-ui-*`. The driver delivery flow in `docs/superpowers/START-HERE.md` is finished: don't run it again.
- Every driver write goes through the offline queue (`services/delivery/actionQueue.ts`). Don't call the API directly for delivered, failed, paid or not paid.
- All text lives in `i18n/en.ts` and `i18n/si.ts`, and a test checks they have the same keys. The Sinhala is a draft that a native speaker still has to review.
- Contrast is tested at 7:1, because drivers use the app outdoors.
- Device checks: `docs/DEVICE-CHECKLIST.md`. Releases: `docs/RELEASE.md`.
