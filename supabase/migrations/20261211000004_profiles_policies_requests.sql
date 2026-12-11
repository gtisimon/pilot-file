-- Pilot profile (qualifications, experience), policy acceptance, and employer staff/job requests.

alter table public.profiles
  add column headline text,
  add column terms_version text,
  add column terms_accepted_at timestamptz,
  add column privacy_version text,
  add column privacy_accepted_at timestamptz;

-- Can this user see that pilot's profile details? (own, admin, approved employer + visible pilot, or employer they applied to)
create or replace function public.can_view_pilot(p_pilot uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select p_pilot = auth.uid() or public.is_admin()
    or (public.is_approved_employer() and exists (select 1 from public.profiles p where p.id = p_pilot and p.visible_to_employers))
    or exists (select 1 from public.applications a join public.jobs j on j.id = a.job_id join public.employers e on e.id = j.employer_id
               where a.pilot_id = p_pilot and e.owner_id = auth.uid());
$$;

create table public.qualifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  kind text not null check (kind in ('Licence (RPL/RPC)', 'Rating', 'Medical', 'Course certificate', 'Radio licence', 'Other')),
  title text not null,
  issuer text,
  number text,
  issued_on date,
  expires_on date,
  file_path text,           -- in the private 'documents' bucket, under <user id>/
  verified boolean not null default false,
  verified_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.qualifications enable row level security;
create policy "view qualifications" on public.qualifications for select using (public.can_view_pilot(user_id));
create policy "own qualifications" on public.qualifications for insert with check (user_id = auth.uid() and not verified);
create policy "edit own qualifications" on public.qualifications for update using (user_id = auth.uid() or public.is_admin());
create policy "delete own qualifications" on public.qualifications for delete using (user_id = auth.uid() or public.is_admin());

-- Only an admin can mark a qualification verified; any change by the pilot clears it.
create or replace function public.guard_qualification() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.is_admin() or auth.uid() is null then
    if new.verified and not old.verified then new.verified_at := now(); end if;
    return new;
  end if;
  if new.verified and not old.verified then raise exception 'Only an admin can verify a qualification'; end if;
  if (new.kind, new.title, new.issuer, new.number, new.issued_on, new.expires_on, new.file_path)
     is distinct from (old.kind, old.title, old.issuer, old.number, old.issued_on, old.expires_on, old.file_path) then
    new.verified := false; new.verified_at := null;
  end if;
  return new;
end $$;
create trigger qualifications_guard before update on public.qualifications for each row execute function public.guard_qualification();

create table public.experience (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  title text not null,
  organisation text,
  location text,
  start_date date,
  end_date date,
  description text,
  created_at timestamptz not null default now()
);
alter table public.experience enable row level security;
create policy "view experience" on public.experience for select using (public.can_view_pilot(user_id));
create policy "own experience" on public.experience for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Private documents: <user id>/<file>. Owner manages; viewers of the pilot can read.
insert into storage.buckets (id, name, public, file_size_limit) values ('documents', 'documents', false, 10485760)
  on conflict (id) do nothing;
create policy "own documents" on storage.objects for all
  using (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "view pilot documents" on storage.objects for select
  using (bucket_id = 'documents' and public.can_view_pilot(((storage.foldername(name))[1])::uuid));

-- Requests from employers for staff, a drone job, or staff training.
create table public.staff_requests (
  id uuid primary key default gen_random_uuid(),
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  request_type text not null check (request_type in ('Pilots / staff', 'Drone job or service', 'Training for our staff')),
  company text not null,
  contact_name text not null,
  email text not null,
  phone text not null,
  location text,
  start_date date,
  duration text,
  people_needed int,
  details text not null,
  status text not null default 'new' check (status in ('new', 'in progress', 'quoted', 'won', 'closed')),
  admin_notes text,
  emailed boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.staff_requests enable row level security;
create policy "anyone can send a request" on public.staff_requests for insert with check (not emailed and status = 'new' and admin_notes is null);
create policy "see own requests" on public.staff_requests for select using (created_by = auth.uid() or public.is_admin());
create policy "admin manages requests" on public.staff_requests for update using (public.is_admin()) with check (public.is_admin());

-- New accounts record the policy versions accepted on the sign-up form.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, role, terms_version, terms_accepted_at, privacy_version, privacy_accepted_at)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    case when new.raw_user_meta_data ->> 'role' = 'employer' then 'employer'::public.user_role else 'pilot'::public.user_role end,
    new.raw_user_meta_data ->> 'terms_version',
    case when new.raw_user_meta_data ? 'terms_version' then now() end,
    new.raw_user_meta_data ->> 'privacy_version',
    case when new.raw_user_meta_data ? 'privacy_version' then now() end
  );
  return new;
end $$;
