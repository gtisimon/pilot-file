-- Pilot File core schema: profiles, courses, sessions, bookings, logbook, resources, jobs.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- profiles
create type public.user_role as enum ('pilot', 'employer', 'admin');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  email text,
  phone text,
  role public.user_role not null default 'pilot',
  rpc_number text,
  ratings text[] not null default '{}',
  region text,
  bio text,
  experience_years int,
  available boolean not null default true,
  visible_to_employers boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    case when new.raw_user_meta_data ->> 'role' = 'employer' then 'employer'::public.user_role
         else 'pilot'::public.user_role end
  );
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- A user may not promote themselves to admin.
create or replace function public.guard_profile_role() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- auth.uid() is null for trusted server-side changes (SQL editor, service role), e.g. making the first admin.
  if new.role is distinct from old.role and auth.uid() is not null and not public.is_admin() then
    if not (old.role = 'pilot' and new.role = 'employer') and not (old.role = 'employer' and new.role = 'pilot') then
      raise exception 'Only an admin can change this role';
    end if;
  end if;
  new.updated_at := now();
  return new;
end $$;

create trigger profiles_guard before update on public.profiles
  for each row execute function public.guard_profile_role();

-- ---------------------------------------------------------------- courses
create table public.courses (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  number int not null default 0,
  title text not null,
  tagline text not null default '',
  summary text not null default '',
  audience text[] not null default '{}',
  requirements text[] not null default '{}',
  included text[] not null default '{}',
  bring text[] not null default '{}',
  outcomes text[] not null default '{}',
  syllabus_path text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.course_levels (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete cascade,
  name text not null,             -- e.g. 'Basic', 'Advanced', 'Course'
  days int not null,
  price_cents int not null check (price_cents >= 0),
  format text not null default '',
  extra_outcomes text[] not null default '{}',
  sort int not null default 0,
  active boolean not null default true
);

create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  level_id uuid not null references public.course_levels (id) on delete cascade,
  start_date date not null,
  end_date date not null,
  venue text not null default 'Virginia Airport, Durban North',
  capacity int not null default 8 check (capacity > 0),
  min_students int not null default 4,
  status text not null default 'scheduled' check (status in ('scheduled', 'closed', 'cancelled')),
  notes text,
  created_at timestamptz not null default now(),
  check (end_date >= start_date)
);

-- ---------------------------------------------------------------- bookings
create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  reference text unique not null default ('PF-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))),
  session_id uuid not null references public.sessions (id),
  user_id uuid references auth.users (id) on delete set null,
  contact_name text not null,
  email text not null,
  phone text not null,
  company text,
  vat_number text,
  seats int not null check (seats between 1 and 20),
  amount_cents int not null,
  payment_method text not null check (payment_method in ('card', 'invoice')),
  status text not null default 'pending'
    check (status in ('pending', 'awaiting_eft', 'paid', 'cancelled', 'expired', 'refunded')),
  hold_expires_at timestamptz,
  paystack_reference text unique,
  paid_at timestamptz,
  notes text,
  created_at timestamptz not null default now()
);

create table public.attendees (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings (id) on delete cascade,
  full_name text not null,
  email text,
  attended boolean,
  certificate_issued boolean not null default false
);

-- Seats taken counts paid bookings, EFT bookings still in their hold, and card bookings in their 15-minute hold.
create or replace view public.session_availability with (security_invoker = false) as
select s.id as session_id,
       s.capacity,
       coalesce(sum(b.seats) filter (
         where b.status = 'paid'
            or (b.status in ('pending', 'awaiting_eft') and b.hold_expires_at > now())
       ), 0)::int as seats_taken
from public.sessions s
left join public.bookings b on b.session_id = s.id
group by s.id;

-- Public-facing list of upcoming dates with seats left.
create or replace view public.upcoming_sessions with (security_invoker = false) as
select s.id, s.level_id, l.course_id, c.slug as course_slug, c.title as course_title, l.name as level_name,
       l.days, l.price_cents, s.start_date, s.end_date, s.venue, s.status,
       greatest(s.capacity - a.seats_taken, 0) as seats_left
from public.sessions s
join public.course_levels l on l.id = s.level_id
join public.courses c on c.id = l.course_id
join public.session_availability a on a.session_id = s.id
where s.start_date >= current_date and s.status <> 'cancelled' and c.active and l.active;

grant select on public.upcoming_sessions to anon, authenticated;
revoke all on public.session_availability from anon, authenticated;

-- Creates a held booking, checking seats under a lock so two people cannot take the last seat.
create or replace function public.create_booking(
  p_session_id uuid,
  p_contact_name text,
  p_email text,
  p_phone text,
  p_company text,
  p_vat_number text,
  p_payment_method text,
  p_attendees jsonb
) returns table (reference text, amount_cents int, status text)
language plpgsql security definer set search_path = public as $$
declare
  v_session public.sessions;
  v_price int;
  v_taken int;
  v_seats int := jsonb_array_length(p_attendees);
  v_booking public.bookings;
  v_att jsonb;
begin
  if v_seats < 1 or v_seats > 20 then raise exception 'Add between 1 and 20 attendees'; end if;
  if p_payment_method not in ('card', 'invoice') then raise exception 'Unknown payment method'; end if;
  if coalesce(trim(p_contact_name), '') = '' or coalesce(trim(p_email), '') = '' or coalesce(trim(p_phone), '') = '' then
    raise exception 'Name, email and phone are required';
  end if;

  select * into v_session from public.sessions where id = p_session_id for update;
  if not found or v_session.status <> 'scheduled' or v_session.start_date < current_date then
    raise exception 'This date is no longer open for booking';
  end if;

  select l.price_cents into v_price from public.course_levels l where l.id = v_session.level_id;

  select seats_taken into v_taken from public.session_availability where session_id = p_session_id;
  if v_taken + v_seats > v_session.capacity then
    raise exception 'Only % seat(s) left on this date', greatest(v_session.capacity - v_taken, 0);
  end if;

  insert into public.bookings (session_id, user_id, contact_name, email, phone, company, vat_number, seats,
                               amount_cents, payment_method, status, hold_expires_at)
  values (p_session_id, auth.uid(), trim(p_contact_name), lower(trim(p_email)), trim(p_phone),
          nullif(trim(p_company), ''), nullif(trim(p_vat_number), ''), v_seats, v_price * v_seats,
          p_payment_method,
          case when p_payment_method = 'card' then 'pending' else 'awaiting_eft' end,
          case when p_payment_method = 'card' then now() + interval '15 minutes' else now() + interval '48 hours' end)
  returning * into v_booking;

  for v_att in select * from jsonb_array_elements(p_attendees) loop
    if coalesce(trim(v_att ->> 'full_name'), '') = '' then raise exception 'Every attendee needs a name'; end if;
    insert into public.attendees (booking_id, full_name, email)
    values (v_booking.id, trim(v_att ->> 'full_name'), nullif(lower(trim(v_att ->> 'email')), ''));
  end loop;

  return query select v_booking.reference, v_booking.amount_cents, v_booking.status;
end $$;

grant execute on function public.create_booking to anon, authenticated;

-- Booking status lookup by reference (the reference is the secret the customer holds).
create or replace function public.get_booking(p_reference text)
returns table (reference text, status text, amount_cents int, seats int, payment_method text, contact_name text,
               email text, course_title text, level_name text, start_date date, end_date date, venue text,
               hold_expires_at timestamptz)
language sql stable security definer set search_path = public as $$
  select b.reference, b.status, b.amount_cents, b.seats, b.payment_method, b.contact_name, b.email,
         c.title, l.name, s.start_date, s.end_date, s.venue, b.hold_expires_at
  from public.bookings b
  join public.sessions s on s.id = b.session_id
  join public.course_levels l on l.id = s.level_id
  join public.courses c on c.id = l.course_id
  where b.reference = upper(trim(p_reference));
$$;

grant execute on function public.get_booking to anon, authenticated;

-- ---------------------------------------------------------------- logbook
create table public.logbook_entries (
  id uuid primary key default gen_random_uuid(),   -- generated on the device so offline entries sync idempotently
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  flight_date date not null,
  aircraft text not null,
  registration text,
  role text not null default 'PIC' check (role in ('PIC', 'Student', 'Instructor', 'Observer')),
  location text,
  operation text not null default 'VLOS' check (operation in ('VLOS', 'EVLOS', 'BVLOS')),
  day_night text not null default 'Day' check (day_night in ('Day', 'Night')),
  purpose text,
  flights int not null default 1 check (flights >= 1),
  minutes int not null check (minutes > 0),
  remarks text,
  instructor_name text,
  instructor_signed boolean not null default false,
  deleted boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.logbook_entries (user_id, flight_date desc);

-- ---------------------------------------------------------------- resources
create table public.resources (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null default 'Guides',
  summary text not null default '',
  body text not null default '',              -- markdown
  file_path text,                              -- in the 'resources' storage bucket
  course_id uuid references public.courses (id) on delete cascade,  -- set = only for students booked on that course
  sort int not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- jobs
create table public.employers (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references auth.users (id) on delete cascade default auth.uid(),
  company_name text not null,
  website text,
  region text,
  description text,
  contact_phone text,
  approved boolean not null default false,
  created_at timestamptz not null default now()
);

create or replace function public.is_approved_employer() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.employers where owner_id = auth.uid() and approved);
$$;

create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  employer_id uuid not null references public.employers (id) on delete cascade,
  title text not null,
  description text not null,
  location text not null,
  job_type text not null check (job_type in ('Full-time', 'Part-time', 'Contract', 'Once-off')),
  requirements text,
  pay text,
  closes_on date,
  status text not null default 'open' check (status in ('open', 'closed')),
  created_at timestamptz not null default now()
);

create table public.applications (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs (id) on delete cascade,
  pilot_id uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  cover_note text,
  status text not null default 'submitted' check (status in ('submitted', 'shortlisted', 'declined', 'hired')),
  created_at timestamptz not null default now(),
  unique (job_id, pilot_id)
);

-- Logbook totals a pilot chooses to show employers.
create or replace function public.pilot_hours(p_user uuid) returns table (total_minutes bigint, total_flights bigint, bvlos_minutes bigint)
language sql stable security definer set search_path = public as $$
  select coalesce(sum(minutes), 0), coalesce(sum(flights), 0), coalesce(sum(minutes) filter (where operation = 'BVLOS'), 0)
  from public.logbook_entries
  where user_id = p_user and not deleted
    and (p_user = auth.uid() or public.is_admin()
         or (public.is_approved_employer() and exists (select 1 from public.profiles p where p.id = p_user and p.visible_to_employers)));
$$;
grant execute on function public.pilot_hours to authenticated;

-- ---------------------------------------------------------------- RLS
alter table public.profiles enable row level security;
alter table public.courses enable row level security;
alter table public.course_levels enable row level security;
alter table public.sessions enable row level security;
alter table public.bookings enable row level security;
alter table public.attendees enable row level security;
alter table public.logbook_entries enable row level security;
alter table public.resources enable row level security;
alter table public.employers enable row level security;
alter table public.jobs enable row level security;
alter table public.applications enable row level security;

-- profiles
create policy "own profile" on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy "employers see visible pilots" on public.profiles for select
  using (visible_to_employers and role = 'pilot' and public.is_approved_employer());
create policy "employers see applicants" on public.profiles for select using (
  exists (select 1 from public.applications a join public.jobs j on j.id = a.job_id
          join public.employers e on e.id = j.employer_id
          where a.pilot_id = profiles.id and e.owner_id = auth.uid()));
create policy "update own profile" on public.profiles for update using (id = auth.uid() or public.is_admin());

-- catalogue: everyone reads active items, admin writes
create policy "read courses" on public.courses for select using (active or public.is_admin());
create policy "admin courses" on public.courses for all using (public.is_admin()) with check (public.is_admin());
create policy "read levels" on public.course_levels for select using (active or public.is_admin());
create policy "admin levels" on public.course_levels for all using (public.is_admin()) with check (public.is_admin());
create policy "read sessions" on public.sessions for select using (true);
create policy "admin sessions" on public.sessions for all using (public.is_admin()) with check (public.is_admin());

-- bookings: owners see their own, admin sees all; inserts only through create_booking()
create policy "own bookings" on public.bookings for select
  using (public.is_admin() or user_id = auth.uid() or lower(email) = lower(auth.jwt() ->> 'email'));
create policy "admin bookings" on public.bookings for update using (public.is_admin()) with check (public.is_admin());
create policy "attendees of own bookings" on public.attendees for select using (
  public.is_admin() or exists (select 1 from public.bookings b where b.id = booking_id
    and (b.user_id = auth.uid() or lower(b.email) = lower(auth.jwt() ->> 'email'))));
create policy "admin attendees" on public.attendees for all using (public.is_admin()) with check (public.is_admin());

-- logbook: strictly own rows
create policy "own logbook" on public.logbook_entries for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "admin reads logbook" on public.logbook_entries for select using (public.is_admin());

-- resources: public ones for all signed-in users; course ones for paid students
create policy "read resources" on public.resources for select using (
  public.is_admin()
  or (published and course_id is null)
  or (published and exists (
        select 1 from public.bookings b
        join public.sessions s on s.id = b.session_id
        join public.course_levels l on l.id = s.level_id
        where l.course_id = resources.course_id and b.status = 'paid'
          and (b.user_id = auth.uid() or lower(b.email) = lower(auth.jwt() ->> 'email')))));
create policy "admin resources" on public.resources for all using (public.is_admin()) with check (public.is_admin());

-- employers
create policy "read approved employers" on public.employers for select using (approved or owner_id = auth.uid() or public.is_admin());
create policy "create own employer" on public.employers for insert with check (owner_id = auth.uid() and not approved);
create policy "update own employer" on public.employers for update
  using (owner_id = auth.uid() or public.is_admin())
  with check (public.is_admin() or (owner_id = auth.uid() and approved = (select e.approved from public.employers e where e.id = employers.id)));

-- jobs: open jobs are public; approved employers manage their own
create policy "read jobs" on public.jobs for select using (
  status = 'open' or public.is_admin()
  or exists (select 1 from public.employers e where e.id = employer_id and e.owner_id = auth.uid()));
create policy "employer manages jobs" on public.jobs for all
  using (public.is_admin() or exists (select 1 from public.employers e where e.id = employer_id and e.owner_id = auth.uid() and e.approved))
  with check (public.is_admin() or exists (select 1 from public.employers e where e.id = employer_id and e.owner_id = auth.uid() and e.approved));

-- applications
create policy "pilot applies" on public.applications for insert with check (pilot_id = auth.uid());
create policy "pilot sees own applications" on public.applications for select using (pilot_id = auth.uid());
create policy "pilot withdraws" on public.applications for delete using (pilot_id = auth.uid());
create policy "employer sees applications" on public.applications for select using (
  public.is_admin() or exists (select 1 from public.jobs j join public.employers e on e.id = j.employer_id
                               where j.id = job_id and e.owner_id = auth.uid()));
create policy "employer updates applications" on public.applications for update using (
  public.is_admin() or exists (select 1 from public.jobs j join public.employers e on e.id = j.employer_id
                               where j.id = job_id and e.owner_id = auth.uid()));

-- ---------------------------------------------------------------- storage
insert into storage.buckets (id, name, public) values ('resources', 'resources', false)
  on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('syllabi', 'syllabi', true)
  on conflict (id) do nothing;

create policy "admin uploads resources" on storage.objects for all
  using (bucket_id in ('resources', 'syllabi') and public.is_admin())
  with check (bucket_id in ('resources', 'syllabi') and public.is_admin());
-- A file can be read by whoever can see the resource row that points at it (RLS on resources applies).
create policy "read permitted resource files" on storage.objects for select
  using (bucket_id = 'resources' and exists (select 1 from public.resources r where r.file_path = storage.objects.name));
