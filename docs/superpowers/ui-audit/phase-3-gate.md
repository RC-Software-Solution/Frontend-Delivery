# Driver UI: screens beside the boards (rebuild, 2026-12-18)

These screenshots come from the iOS simulator (iPhone 16e, Expo Go, `kasun.silva@seed.rc.local`) running against the local Docker stack. The delivery and order services came from `feat/driver-delivery-flow`, because the shared Backend checkout does not serve the driver endpoints yet. Each section names the board it is compared with: v1 boards in `../mockups/png/`. No v2 boards exist (Task V1 was not drawn; see the plan's rebuild notes), so a v2 change is compared with the v2 spec text instead.

This page does not claim the app matches the mockups. Every difference found is listed, with what owns it.

## Sign in · board `SignIn`

![Sign in with the error banner](after/00-signin-error.png)

- Same layout: title, language switch, red banner, labelled fields, Show, Sign in.
- **Difference:** the language buttons read "English" and "සිංහල", not "EN" and "සිං". The full names come from the plan's test, and Settings uses the same labels. Owner: decision for the owner.

## Areas · boards `Areas-1area`, `Areas-3areas` (+ v2 D1)

![One area](after/01-areas-one-area.png) ![Two areas](after/02-areas-two-areas.png) ![Progress after a handover](after/02b-areas-progress.png)

- v2 D1 as specified: the hero card has the order count at count size and the parcels on the line below. The meal switcher is a segmented control, and the rows have progress bars.
- **Difference from the v1 board:** the to-deliver line is split, as v2 asks. The board's "Delivery time" line now reads "Lunch · Delivery time".
- The waiting-to-send banner: see [18](after/18-offline-after-restart.png).
- **Not checked:** four areas visible at font scale 1.3. The seed driver holds two areas, and the simulator's font scale was not changed. Owner: the Android device pass (checklist "Rider rules").

## Stops · boards `Stops-hostel`, `Stops-house`, `Card-states` (+ v2 D3)

![Waiting orders, before the name fix](after/03-stops-waiting.png) ![On the way](after/04-stops-on-the-way.png) ![Expanded card](after/05-stops-expanded-card.png) ![Card states](after/08-card-states.png)

- [03](after/03-stops-waiting.png) shows the card before the fix in commit `368a7d5`: names were cut to "Sunethra Dissa…". After the fix ([04](after/04-stops-on-the-way.png)), the name has the full width and wraps to two lines.
- v2 D3 is in: collapsed cards have an avatar, `#REF`, a chip with a dot, the amount, a stripe, and the 56 dp Delivered button. Tapping opens Call, Failed and More.
- The sticky address headers (V8) show in [05](after/05-stops-expanded-card.png).
- **Differences:**
  - Group headers read "1 orders". The plan's strings and tests use `{count} orders`, so there is no singular form. Owner: copy follow-up for the owner.
  - The counts strip uses one wide tile plus three small tiles, not the board's 2×2.
  - With long names, a collapsed card is about 135 pt tall, so four or five cards fit on a 390 × 844 screen when the address headers are shared (v2 criterion 2 asks for five).
  - Call hidden at hostel stops and "Phone …1234" for duplicate names are covered by jest only: the seed data has neither.

## Handover · boards `Handover-twostep`, `Handover-onetap`, `Failed`, `More` (+ v2 D4)

![Two-step sheet](after/06-handover-two-step-sheet.png) ![One tap](after/11-handover-one-tap.png) ![Undo bar](after/12-undo-bar.png) ![Failed](after/07-failed-sheet.png) ![More](after/09-more-sheet.png)

- v2 D4 is in: the title is "Delivered to {name}. Was it paid?", and Paid and Not paid have equal weight side by side. One tap is a slide to confirm, with the shared Undo bar. [12](after/12-undo-bar.png) also catches the success check (D5) and the card sliding out.
- The slide crashed Expo Go the first time (a JS function called on the UI thread). It was fixed in `5d92dd4` and re-tested on the simulator.
- **Not captured:** the slide half-way (the simulator cannot hold a touch for a screenshot), and the already-paid sheet (covered by jest).

## Unpaid · board `Unpaid`

![Unpaid](after/13-unpaid.png) ![Mark paid confirmation](after/14-unpaid-confirm.png)

- As on the board: day groups with count and total, cards with Mark paid, the Outstanding footer, and the confirmation sheet.

## Settings, Manage areas, Tab bar · boards `Settings`, `ManageAreas`, `TabBar` (+ v2 D6)

![Settings](after/10-settings.png) ![Log out blocked](after/19-logout-blocked.png) ![Manage areas](after/15-manage-areas.png)

- The tab bar is the v2 floating card, with a filled active icon and the Unpaid badge (visible in most screenshots).
- Manage areas opened on the default meal in this screenshot. It now opens on the meal chosen on Areas (fixed after the run, covered by jest).

## Offline · spec §6.6, success criterion 6

![Stops offline, first load](after/16-stops-offline-first-load.png) ![Waiting to send](after/17-offline-waiting-to-send.png) ![After an app restart](after/18-offline-after-restart.png)

- A handover with no connection shows "Waiting to send". It survives killing the app ("2 updates waiting to send"), and log out is blocked. When the connection returned, the queue sent Delivered and Not paid within the 15 s retry, and the server shows `delivered / unpaid`.
- "No connection" here meant stopping the dev API router. Airplane mode on a real Android phone is still on the checklist.

## Sinhala · board `Sinhala`

![Settings](after/20-si-settings.png) ![Areas](after/21-si-areas.png) ![Stops](after/22-si-stops.png) ![Handover sheet](after/23-si-handover-sheet.png)

- Every string on these screens is in Sinhala. The count and title sizes are 2 sp larger (A6).
- Customer names, area names and addresses come from the server and stay in English.
- A native speaker still has to review the draft (`docs/client-notes/2026-12-18-sinhala-strings.md`).

## Covered by jest only (no device evidence)

Areas empty states (not assigned today, no areas in this meal), a refused update with Dismiss, the 401 "Sign in again" prompt, two quick one-tap handovers sharing the Undo bar, Take and Release in Manage areas, Call hidden at hostel stops, duplicate-name phone digits, the already-paid sheet, keep-awake, reduce motion.
