# Delivery app: device checklist

For the driver UI after the modernization (spec `docs/superpowers/specs/2026-10-29-driver-ui-modernization-design.md` and its v2 addendum). One box per behaviour. Run it on an Android phone before release. The iOS list at the end has been checked on the iOS simulator only.

**Before you start**
- The Backend stack must serve the driver endpoints from `feat/driver-delivery-flow`: `GET /api/delivery/summary`, `POST /api/delivery/orders/start-delivery`, and `payment_status=any` on the area orders.
- You need a delivery-person account assigned to today's sessions in Admin → Meal Sessions → Delivery.
- Never cancel or edit a customer's order from this device.

`[sim]` marks a box that passed on the iOS simulator (iPhone 16e, Expo Go) on 2026-12-18. The screenshots are in `docs/superpowers/ui-audit/after/`.

## Sign in
- [x] [sim] Language switch (English / සිංහල) works before signing in.
- [x] [sim] Empty fields show "Email is required" and "Password is required". Each message goes once you type.
- [x] [sim] A wrong password shows the red banner "Invalid email or password. Please try again".
- [x] [sim] A good sign-in goes straight to Areas. There is no success popup and no "Remember me".
- [ ] A non-driver account shows "Only delivery personnel are allowed to access this application".

## Areas (the handlebar screen)
- [x] [sim] One hero card for the first area with orders left: order count in large type, parcels below it, progress bar, delivered and collected line.
- [x] [sim] Other areas are compact rows with progress. A finished area shows a check and "All delivered".
- [x] [sim] The meal switcher appears when there is more than one session, and the session state shows below it ("Lunch · Delivery time").
- [x] [sim] "N updates waiting to send" appears while the phone holds unsent updates.
- [ ] The screen does not dim while Areas is open for 2 minutes. Keep-awake cannot be seen on the simulator.
- [ ] Pull to refresh reloads the counts.
- [ ] Not assigned today shows the message with Refresh. No areas in this meal shows the message with "Manage areas". Both are covered by jest only so far.

## Stops
- [x] [sim] Counts strip, Start delivery (disabled with "Available after ordering closes" while ordering is open), search, and the four filters.
- [x] [sim] Orders are grouped by address, and the address headers stick while scrolling.
- [x] [sim] A collapsed card shows the avatar, the full name (two lines if needed), `#REF` with look-alikes mapped (no 0/O or 1/I/L), the amount, the status chip with a dot, the status stripe, and the Delivered button while the order is on the way.
- [x] [sim] Tapping a card expands it to show the address, items and parcels, Call, Failed and More. Only one card is open at a time.
- [ ] Call is hidden at a hostel stop (two or more orders at one address). It opens the dialler with the number at a house. Covered by jest; the seed data has no shared addresses.
- [ ] When two orders share a name, both show "Phone …1234". Covered by jest.
- [x] [sim] Start delivery → "Start delivery?" sheet → Start → "Delivery started / 5 orders are on the way".

## Handover, two steps (default)
- [x] [sim] Delivered opens "Delivered to {name}. Was it paid?". Paid and Not paid are the same size and colour. Back sends nothing.
- [x] [sim] Paid sends Delivered, then Paid, and the card leaves "To deliver".
- [ ] The card does not flash back to "On the way" before the reload. The flash was seen on the simulator and then fixed; the fix has unit tests but has not been rechecked on a device.
- [ ] On an order already paid, the sheet asks only "Mark delivered to {name}?". Covered by jest.

## Handover, one tap
- [x] [sim] The card shows "Slide: delivered, paid" and a "Delivered, not paid" button.
- [x] [sim] Sliding to the end queues the order and shows the Undo bar "Delivered to {name} · Paid / Sending in 5 s".
- [x] [sim] Undo inside 5 seconds sends nothing.
- [x] [sim] Without Undo, both actions are sent after 5 seconds.
- [ ] Two quick handovers share one bar ("2 pending"), and Undo takes back only the newest. Covered by jest.
- [ ] With a screen reader, a double tap on the slide confirms it.

## Failed
- [x] [sim] Mark failed stays off until a preset is chosen or text is typed. A preset fills the box.
- [x] [sim] Mark failed sends the order to Failed, and the card shows the Failed and Not paid chips.

## More (payment corrections)
- [x] [sim] On a delivered, paid order, More offers "Mark not paid", then a "Mark not paid?" confirmation step with Back.
- [ ] On a waiting order with payment pending, More offers Mark paid and Mark not paid without delivering. Covered by jest.

## Offline (spec success criterion 6)
- [x] [sim] With no connection, a handover shows "Waiting to send" on the card.
- [x] [sim] After the app is killed and reopened, Areas still shows "2 updates waiting to send".
- [x] [sim] Log out is blocked with "2 updates are not sent yet. Connect to the internet…".
- [x] [sim] When the connection returns, the updates are sent within 15 seconds without any tap, and the block on log out clears.
- [ ] On Android: test with airplane mode on a real phone. The simulator check stopped the dev API router instead.
- [ ] A 401 while sending shows "Sign in again" and keeps the updates. Covered by jest.

## Unpaid
- [x] [sim] Shows the unpaid orders of every area held today, grouped by day ("Today" first) with totals, and the Outstanding footer.
- [x] [sim] Mark paid opens the "Mark paid?" confirmation, and Back sends nothing.
- [x] [sim] The Unpaid tab badge shows the count.

## Settings
- [x] [sim] Language applies at once to every screen, and the choice is kept.
- [x] [sim] The handover style switches between two steps and one tap.
- [x] [sim] Shows "Signed in as {name}". Log out returns to Sign in.

## Manage areas
- [x] [sim] Meal switcher, My areas with Release, and Covered by other drivers with no button.
- [ ] Take a free area, and Release (hidden when it is your last area). Covered by jest; the seed has no free area.

## Sinhala
- [x] [sim] Areas, Stops, the handover sheet and Settings are in Sinhala, and the count and title text is larger.
- [ ] A native speaker chosen by the client reviews every string. The list is in `docs/client-notes/2026-12-18-sinhala-strings.md`.

## Rider rules (Android phone)
- [ ] Font scale 1.3: Areas still shows four areas in English and three in Sinhala, with no clipped count.
- [ ] Frame times on Areas and Stops: run `bash scripts/perf-frames.sh` three times on each.
- [ ] Read the screen in sunlight on the handlebar.

## Error reporting (go-live O1)
- [ ] After a render error the app shows "Something went wrong. Please try again." with Try again, not a blank screen. Covered by jest.
- [ ] With a Sentry DSN in the build, a deliberate error (Backend `docs/deploy/SENTRY.md`) shows up in the `rc-delivery` project with no customer name, phone or address in it.
