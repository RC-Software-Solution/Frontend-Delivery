# RC Frontend-Delivery — Overview

> **Current handover:** [`CLAUDE.md`](CLAUDE.md), then `docs/HANDOVER.md` in the private `Backend` repo. The description of the app below is current. `GO-LIVE-PLAYBOOK.md` no longer exists.

RC is a food-delivery platform: a customer app, this delivery-driver app, an admin console, and a backend of microservices. This file is a brief orientation for anyone (including a future Claude Code session) opening this repo on its own, without the rest of the project's context. Full detail lives in the RC root: `../GO-LIVE-PLAYBOOK.md` and `../AWS-INFRASTRUCTURE-PLAYBOOK.md`.

> **Driver UI (December 2026):** the screens were rebuilt for riders. The spec and plans are in `docs/superpowers/specs/2026-10-29-driver-ui-*` and `docs/superpowers/plans/2026-10-29-driver-ui-*`, and the device checklist is `docs/DEVICE-CHECKLIST.md`. The earlier driver delivery flow starts at `docs/superpowers/START-HERE.md`.

## What this repo is

An Expo/React Native app (file-based routing via `expo-router`) — the app delivery drivers use to see assigned orders and mark payment collected. **`main` is the branch to use here** — it's already ahead of `origin/dev`, which is missing most of the real service-integration code found on `main`.

## Current status

Built against real backend APIs, with the rider UI from the December 2026 rebuild:
- **Navigation.** Tabs: Areas, Unpaid and Settings. Stops and Manage areas open on top. A signed-in driver lands on Areas.
- **Areas** (the handlebar screen). Every area the driver holds in a meal: a hero card for the next area, then compact rows with progress. The screen stays awake. It shows "N updates waiting to send".
- **Stops.** One area in one meal, with orders grouped by address. Collapsible cards show the name, a look-alike-safe `#REF`, the status and the amount. Start delivery opens once ordering closes. Search and filters.
- **Handover.** Two steps by default ("Was it paid?" with equal-weight Paid and Not paid). One tap is a setting: slide to confirm, with a 5-second shared Undo. Failed needs a reason (presets are sent in English). More holds the payment corrections.
- **Offline queue.** Every driver write (delivered, failed, paid, not paid) is saved on the phone first (`services/delivery/actionQueue.ts`, key `rc_action_queue:<userId>`). It is sent at once, again when the app returns to the foreground, and every 15 s while anything waits. A 401 pauses the queue and asks the driver to sign in again. Log out is blocked while updates wait.
- **Unpaid.** Unpaid orders from every area held today, grouped by day, with Mark paid. The Unpaid tab shows a badge.
- **Settings.** Language (English or Sinhala; the Sinhala is a draft for review), handover style, and log out.
- **Theme and UI kit.** `theme/` holds the tokens, with a 7:1 contrast test. `components/ui/` holds the kit. All strings come from `i18n/en.ts` and `i18n/si.ts`, and a test checks they have the same keys.
- **Tests.** Jest unit and screen tests run with `npm test`.

No live GPS/location tracking anywhere in the codebase (no `expo-location`, no geolocation, no map). "Location Service Integration" here means a static named-area picker, not real-time driver tracking.

Driver delivery flow (spec and task notes): `docs/superpowers/START-HERE.md`.

## Backend it talks to

`user-service` (auth), `delivery-service` (orders/payment status), `locations-service` (areas) — see `../Backend/OVERVIEW.md` for what's actually built there.

## Deployment direction

Ships to the App Store and Google Play via **EAS Build** (free tier covers this app's build volume). Cash-on-delivery only at launch. See `../GO-LIVE-PLAYBOOK.md` for account setup (Apple/Google) and timeline.
