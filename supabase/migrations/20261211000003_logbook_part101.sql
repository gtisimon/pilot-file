-- Pilot logbook changes for SACAA Part 101, regulation 101.03.7.

-- Pilot logbook: more particulars per entry.
alter table public.logbook_entries
  add column session_type text not null default 'Flight' check (session_type in ('Flight', 'Simulator')),
  add column rpa_class text,
  add column takeoff_place text,
  add column landing_place text,
  add column takeoff_time time,
  add column landing_time time,
  add column instructor_licence text,
  add column signed_at timestamptz;

-- Signed entries are locked: neither the pilot nor the app can change or delete them afterwards.
create or replace function public.lock_signed_logbook_entries() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' and new.instructor_signed and not old.instructor_signed then
    new.signed_at := now();
  end if;
  if old.instructor_signed and not public.is_admin() then
    if tg_op = 'DELETE' then raise exception 'A signed logbook entry cannot be deleted'; end if;
    if (new.flight_date, new.aircraft, new.registration, new.role, new.location, new.operation, new.day_night, new.flights,
        new.minutes, new.session_type, new.instructor_name, new.instructor_licence, new.deleted, new.takeoff_place,
        new.landing_place, new.takeoff_time, new.landing_time, new.rpa_class, new.instructor_signed)
       is distinct from
       (old.flight_date, old.aircraft, old.registration, old.role, old.location, old.operation, old.day_night, old.flights,
        old.minutes, old.session_type, old.instructor_name, old.instructor_licence, old.deleted, old.takeoff_place,
        old.landing_place, old.takeoff_time, old.landing_time, old.rpa_class, old.instructor_signed) then
      raise exception 'A signed logbook entry cannot be changed';
    end if;
  end if;
  new.updated_at := now();
  return case when tg_op = 'DELETE' then old else new end;
end $$;

create trigger logbook_lock before update or delete on public.logbook_entries
  for each row execute function public.lock_signed_logbook_entries();

create or replace function public.stamp_signed_on_insert() returns trigger
language plpgsql as $$
begin
  if new.instructor_signed and new.signed_at is null then new.signed_at := now(); end if;
  return new;
end $$;
create trigger logbook_sign_insert before insert on public.logbook_entries
  for each row execute function public.stamp_signed_on_insert();

-- Each time the pilot prints the logbook (101.03.7(2): print electronic logbooks at least every 90 days).
create table public.logbook_prints (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  printed_at timestamptz not null default now(),
  from_date date,
  to_date date,
  entries int not null default 0
);
alter table public.logbook_prints enable row level security;
create policy "own prints" on public.logbook_prints for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Hours shown to employers and on the account page count flight time only, not simulator time.
create or replace function public.pilot_hours(p_user uuid) returns table (total_minutes bigint, total_flights bigint, bvlos_minutes bigint)
language sql stable security definer set search_path = public as $$
  select coalesce(sum(minutes), 0), coalesce(sum(flights), 0), coalesce(sum(minutes) filter (where operation = 'BVLOS'), 0)
  from public.logbook_entries
  where user_id = p_user and not deleted and session_type = 'Flight'
    and (p_user = auth.uid() or public.is_admin()
         or (public.is_approved_employer() and exists (select 1 from public.profiles p where p.id = p_user and p.visible_to_employers)));
$$;
