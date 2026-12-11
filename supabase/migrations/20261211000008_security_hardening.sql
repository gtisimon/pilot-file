-- Security hardening from the Supabase advisor.

-- Seats left are now counted by a definer function, so the public view can run with the caller's rights.
create or replace function public.seats_taken(p_session uuid) returns int
language sql stable security definer set search_path = public as $$
  select coalesce(sum(b.seats) filter (
           where b.status = 'paid' or (b.status in ('pending', 'awaiting_eft') and b.hold_expires_at > now())), 0)::int
  from public.bookings b where b.session_id = p_session;
$$;

create or replace view public.upcoming_sessions with (security_invoker = true) as
select s.id, s.level_id, l.course_id, c.slug as course_slug, c.title as course_title, l.name as level_name,
       l.days, l.price_cents, s.start_date, s.end_date, s.venue, s.status,
       greatest(s.capacity - public.seats_taken(s.id), 0) as seats_left
from public.sessions s
join public.course_levels l on l.id = s.level_id
join public.courses c on c.id = l.course_id
where s.start_date >= current_date and s.status <> 'cancelled' and c.active and l.active;
grant select on public.upcoming_sessions to anon, authenticated;

-- Trigger functions are never called directly.
revoke execute on function public.guard_listing(), public.guard_profile_role(), public.guard_qualification(),
  public.handle_new_user(), public.lock_signed_logbook_entries(), public.stamp_signed_on_insert()
  from public, anon, authenticated;

-- Signed-in only.
revoke execute on function public.accept_bid(uuid), public.gig_contacts(uuid), public.listing_contact(uuid),
  public.count_listing_view(uuid), public.start_resource_purchase(uuid), public.pilot_hours(uuid)
  from public, anon;
grant execute on function public.accept_bid(uuid), public.gig_contacts(uuid), public.listing_contact(uuid),
  public.count_listing_view(uuid), public.start_resource_purchase(uuid), public.pilot_hours(uuid)
  to authenticated;

alter function public.stamp_signed_on_insert() set search_path = public;
