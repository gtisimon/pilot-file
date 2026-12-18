# Demo data

Fictional demo content so the platform can be seen in use: 8 pilots (profiles, qualifications, work history,
SACAA Part 101 logbooks), 4 approved employers with 8 jobs and applications, 7 projects with bids,
4 past course dates with paid bookings, staff requests, a paid resource purchase, and 8 buy and sell listings.

- Load: run `demo_data.sql` in the Supabase SQL editor (or via the Supabase MCP). Sends no email, takes no payment.
- Remove everything: run `remove_demo_data.sql`. Real users, courses, upcoming dates and resources are untouched.
- Regenerate after editing the content: `python3 scripts/demo/gen_demo_sql.py`.

How demo rows are marked: auth users have `raw_app_meta_data.demo = true` and `@example.com` emails
(everything they own is removed by cascade); course dates, bookings and purchases have notes `DEMO DATA`;
staff requests have admin_notes `DEMO DATA`. Demo bookings are on past dates only, so no live seats are taken.

Demo logins (password `PilotFileDemo2026!`): `demo.pilot@example.com` (pilot Lindiwe Dube) and
`demo.employer@example.com` (employer Coastline Aerial Services). The other demo accounts have random passwords.
