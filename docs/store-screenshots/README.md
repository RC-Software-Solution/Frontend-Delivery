# App Store screenshots: driver app

Taken on 27 December 2026 on the iPhone 17 simulator (iOS 26.3, Expo Go) with local test data. No real people, orders or addresses.

- Size 1206 x 2622, PNG, no transparency: an iPhone size App Store Connect accepts. It takes 1 to 10 per size.
- Suggested order: `01-areas`, `02-stops`, `03-paid`, `04-unpaid`, `05-areas-sinhala`.

Before submitting:

- **iPad:** `app.json` has `supportsTablet: true`, so Apple will also ask for iPad screenshots. Set it to `false` if drivers only use phones. Decide before the first release, because iPad support can't be removed later.
- **Name:** `app.json` still has the name `RC_Delivery`, which shows under the icon. Set the final name first.
- Retake `05-areas-sinhala` if the Sinhala review changes any wording.

To retake without a Mac, use a real iPhone with a preview build. New simulator PNGs carry a transparency channel, which Apple rejects: remove it first. Google Play needs its own set, from an Android phone or emulator.
