# Pilot File

Drone pilot training bookings with online payment, a free offline logbook, free resources, and a pilots-and-employers jobs board. One React codebase runs as the website, an installable web app, and iOS/Android apps.

## Stack
- React 19 + Vite + Tailwind (src/)
- Supabase: Postgres with row-level security, auth, storage, edge functions (supabase/)
- Paystack for card, Capitec Pay and EFT payments (supabase/functions/payments, paystack-webhook)
- Resend for booking emails
- Capacitor for the iOS and Android apps (android/, ios/)
- Hosting: Cloudflare Pages (static site from `dist/`)

## Run it locally
```
npm install
cp .env.example .env.local
npx supabase start          # needs Docker; applies migrations and seed.sql
npm run dev                 # http://localhost:5173
```
Make yourself admin after signing up: in the SQL editor run
`update profiles set role = 'admin' where email = 'you@example.com';`

## Environment
Front end (`.env.local`, or Cloudflare Pages settings):
- `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`
- `VITE_SITE_URL` (e.g. https://pilotfile.co.za), `VITE_CONTACT_EMAIL`, `VITE_CONTACT_PHONE`

Edge function secrets (Supabase dashboard › Edge Functions › Secrets):
- `PAYSTACK_SECRET_KEY` (sk_test_… while testing, sk_live_… to go live)
- `SITE_URL`, `ADMIN_EMAIL`, `CONTACT_PHONE`
- `RESEND_API_KEY`, `EMAIL_FROM` (e.g. `Pilot File <bookings@pilotfile.co.za>`)
- `BANK_DETAILS` for EFT bookings, lines separated by `|`

Paystack dashboard › Settings › API Keys & Webhooks: set the webhook URL to
`https://<project-ref>.supabase.co/functions/v1/paystack-webhook`.

## Booking flow
1. `create_booking()` holds seats under a row lock (15 minutes for card, 48 hours for EFT).
2. `payments` `start` opens a Paystack checkout (or emails EFT details).
3. Paystack calls `paystack-webhook`; the signature is checked and the payment re-verified before the booking is marked paid and emails go out. The booking page also verifies on return, so a late webhook doesn't matter.
4. Admin marks EFT bookings paid in Admin › Bookings.

## Mobile apps
```
npm run app:android   # opens Android Studio
npm run app:ios       # opens Xcode (Mac only; run `npx cap sync ios` first)
```
Payments open in the system browser, as Apple and Google allow for in-person services.
