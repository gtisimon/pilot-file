-- Users can now delete their own account (delete-account function). Purchases are financial records that must be kept
-- for 5 years, so they stay behind without the link to the account, the same way bookings already do.
alter table public.resource_purchases alter column user_id drop not null;
alter table public.resource_purchases drop constraint resource_purchases_user_id_fkey;
alter table public.resource_purchases add constraint resource_purchases_user_id_fkey
  foreign key (user_id) references auth.users (id) on delete set null;

-- Signed logbook entries can't be deleted, which also stopped the account from being deleted. When the account itself is
-- deleted its auth.users row is already gone by the time this runs, so let those deletes through.
create or replace function public.lock_signed_logbook_entries() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' and not exists (select 1 from auth.users where id = old.user_id) then return old; end if;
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
