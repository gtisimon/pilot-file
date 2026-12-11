-- Free and paid resources: free training, tips, templates and useful links for everyone,
-- plus paid items bought through the same Paystack checkout as course bookings.
--
-- A paid resource shows its title, summary and preview (resources.body) to everyone.
-- The full lesson text lives in resource_locked and the download in the private 'resources' bucket;
-- both open only for admins and for buyers with a paid purchase.

alter table public.resources
  add column kind text not null default 'Guide'
    check (kind in ('Training', 'Tips', 'Guide', 'Checklist', 'Template', 'Video', 'Link')),
  add column price_cents int not null default 0 check (price_cents >= 0),
  add column external_url text,
  add column video_url text,
  add column read_minutes int,
  add column featured boolean not null default false,
  add column updated_at timestamptz not null default now();

create table public.resource_locked (
  resource_id uuid primary key references public.resources (id) on delete cascade,
  body text not null default ''          -- markdown, the full paid content
);

create table public.resource_purchases (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default ('PR-' || upper(substr(md5(gen_random_uuid()::text), 1, 8))),
  resource_id uuid not null references public.resources (id) on delete restrict,
  user_id uuid not null references auth.users (id) on delete cascade,
  email text not null,
  amount_cents int not null check (amount_cents > 0),
  status text not null default 'pending' check (status in ('pending', 'paid', 'refunded')),
  paystack_reference text,
  paid_at timestamptz,
  emailed boolean not null default false,
  notes text,
  created_at timestamptz not null default now()
);
create index on public.resource_purchases (user_id);
create index on public.resource_purchases (resource_id);
create unique index resource_purchases_one_paid on public.resource_purchases (resource_id, user_id) where status = 'paid';

-- True when the signed-in user may open the full content of a resource.
create or replace function public.can_access_resource(p_resource uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_admin() or exists (
    select 1 from public.resources r
    where r.id = p_resource and r.published
      and (
        (r.price_cents = 0 and (
          r.course_id is null
          or exists (
            select 1 from public.bookings b
            join public.sessions s on s.id = b.session_id
            join public.course_levels l on l.id = s.level_id
            where l.course_id = r.course_id and b.status = 'paid'
              and (b.user_id = auth.uid() or lower(b.email) = lower(auth.jwt() ->> 'email')))))
        or exists (
          select 1 from public.resource_purchases p
          where p.resource_id = r.id and p.user_id = auth.uid() and p.status = 'paid')));
$$;

-- Starts (or reuses) a purchase for the signed-in user and returns its reference.
create or replace function public.start_resource_purchase(p_resource uuid) returns text
language plpgsql security definer set search_path = public as $$
declare
  r public.resources;
  ref text;
  uemail text;
begin
  if auth.uid() is null then raise exception 'Please sign in to buy this resource'; end if;
  select * into r from public.resources where id = p_resource and published;
  if not found then raise exception 'This resource is not available'; end if;
  if r.price_cents = 0 then raise exception 'This resource is free'; end if;
  if exists (select 1 from public.resource_purchases where resource_id = r.id and user_id = auth.uid() and status = 'paid') then
    raise exception 'You already own this resource';
  end if;
  select email into uemail from auth.users where id = auth.uid();
  select reference into ref from public.resource_purchases
    where resource_id = r.id and user_id = auth.uid() and status = 'pending' and amount_cents = r.price_cents
    order by created_at desc limit 1;
  if ref is null then
    insert into public.resource_purchases (resource_id, user_id, email, amount_cents)
    values (r.id, auth.uid(), coalesce(uemail, auth.jwt() ->> 'email'), r.price_cents)
    returning reference into ref;
  end if;
  return ref;
end $$;

alter table public.resource_locked enable row level security;
alter table public.resource_purchases enable row level security;

create policy "read unlocked content" on public.resource_locked for select using (public.can_access_resource(resource_id));
create policy "admin locked content" on public.resource_locked for all using (public.is_admin()) with check (public.is_admin());

create policy "own purchases" on public.resource_purchases for select using (user_id = auth.uid() or public.is_admin());
create policy "admin purchases" on public.resource_purchases for update using (public.is_admin()) with check (public.is_admin());

-- Files: free ones for whoever can see the row; paid ones only for buyers and admins.
drop policy "read permitted resource files" on storage.objects;
create policy "read permitted resource files" on storage.objects for select
  using (bucket_id = 'resources' and exists (
    select 1 from public.resources r where r.file_path = storage.objects.name and public.can_access_resource(r.id)));

grant execute on function public.can_access_resource(uuid) to anon, authenticated;
grant execute on function public.start_resource_purchase(uuid) to authenticated;

-- Existing seeded items: set their kind.
update public.resources set kind = 'Checklist' where category = 'Checklists';
