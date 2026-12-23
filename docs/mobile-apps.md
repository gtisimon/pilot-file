# Android and iPhone apps

The apps are the website packed with Capacitor (`capacitor.config.ts`, `android/`, `ios/`). App id: `za.co.pilotfile.app`.
Both are built in GitHub: **Actions > Build Android and iOS apps > Run workflow**. No Mac or Android Studio needed.

| Choice | Result |
|---|---|
| Platform `android` | `android-app` download at the bottom of the run page: `PilotFile.apk` (install on a phone to test) and `PilotFile.aab` (upload in Play Console) |
| Platform `ios` with "Send to TestFlight" ticked | The build appears in App Store Connect > TestFlight and in the TestFlight app on testers' iPhones |

The public only gets an app when someone presses the submit button in App Store Connect or Play Console.
The version is the `version` in `package.json`; build numbers go up by themselves.

## Accounts
Register both as the company, not as a person. Both then need the company's D-U-N-S number (free).
- **Apple Developer Program**, organisation: USD 99 a year.
- **Google Play Console**, organisation: one-time fee. A new personal account also has to run a test with real testers before it can publish.

## GitHub secrets
Settings > Secrets and variables > Actions > New repository secret.

| Secret | Where it comes from |
|---|---|
| `ANDROID_KEYSTORE_BASE64` | The upload key file (PKCS12, alias `upload`) as base64 text |
| `ANDROID_KEYSTORE_PASSWORD` | That file's password |
| `APPLE_TEAM_ID` | developer.apple.com > Account > Membership details |
| `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_P8` | App Store Connect > Users and Access > Integrations > App Store Connect API > Team Keys. Role **Admin** (Apple only lets Admin keys use its cloud signing). The `.p8` file downloads once; paste its whole text |

Keep a backup of the Android upload key. If it is lost, Google can reset it, because Play App Signing holds the real app key.

## First release
1. App Store Connect: add the app with bundle id `za.co.pilotfile.app` (register the id first under Certificates, Identifiers & Profiles, with Associated Domains ticked).
2. Play Console: create the app and upload the first `.aab` to Internal testing.
3. Add the link files so payment and account emails open in the app:
   - `public/.well-known/assetlinks.json` with the SHA-256 fingerprints from Play Console > App signing (app key and upload key)
   - `public/.well-known/apple-app-site-association` with `<APPLE_TEAM_ID>.za.co.pilotfile.app`, served as JSON
   Until then those links open the website, which also works.
4. Store forms: privacy policy `https://pilotfile.co.za/privacy`. Data collected: name, email, phone, photos and documents, logbook, purchases; linked to the user, never used for tracking. Give the reviewers a demo login.

## Store rules the code follows
- Course bookings are in-person training, so they are paid with Paystack in the browser sheet. **Premium resources are digital**, which Apple and Google only allow through their own payments, so the apps don't list or sell them (`src/pages/Resources.tsx`).
- Accounts can be deleted under My account (`supabase/functions/delete-account`, deployed with `verify_jwt` off).
- Jobs, projects and listings each have a report link.
- iPhone only for now. iPad can be added later, but Apple doesn't let an app drop it again.
