-- Removes ALL Pilot File demo data loaded by supabase/demo/demo_data.sql, in one step.
-- Demo rows are: auth users with raw_app_meta_data.demo = true (and everything they own, via cascades),
-- course dates and bookings with notes = 'DEMO DATA', and staff requests with admin_notes 'DEMO DATA'.
-- Real users, courses, upcoming dates and resources are not touched.
begin;
delete from public.bookings
 where notes = 'DEMO DATA'
    or user_id in (select id from auth.users where raw_app_meta_data ->> 'demo' = 'true');
delete from public.sessions where notes = 'DEMO DATA'
  and not exists (select 1 from public.bookings b where b.session_id = sessions.id);
delete from public.staff_requests where admin_notes like 'DEMO DATA%';
-- Signed logbook entries are locked by a trigger; switch it off just for this delete.
alter table public.logbook_entries disable trigger logbook_lock;
delete from auth.users where raw_app_meta_data ->> 'demo' = 'true';
alter table public.logbook_entries enable trigger logbook_lock;
commit;

-- Check: all of these should be 0
select (select count(*) from auth.users where raw_app_meta_data ->> 'demo' = 'true') as demo_users,
       (select count(*) from public.sessions where notes = 'DEMO DATA') as demo_dates,
       (select count(*) from public.bookings where notes = 'DEMO DATA') as demo_bookings,
       (select count(*) from public.staff_requests where admin_notes like 'DEMO DATA%') as demo_requests;
