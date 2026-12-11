-- Buy and sell: pilots list drones, payloads, batteries and spares; buyers send enquiries.
-- Hidden behind the 'marketplace_enabled' site setting: while it is off only admins can see or use it.

create table public.site_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);
insert into public.site_settings (key, value) values ('marketplace_enabled', 'false') on conflict do nothing;

create or replace function public.feature_on(p_key text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select value = 'true'::jsonb from public.site_settings where key = p_key), false);
$$;

create or replace function public.can_use_marketplace() returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_admin() or public.feature_on('marketplace_enabled');
$$;

create table public.listings (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  title text not null check (length(title) between 3 and 120),
  category text not null check (category in
    ('Drones', 'Cameras and payloads', 'Batteries and chargers', 'Spares and accessories', 'Docks and ground stations', 'Software and licences', 'Other')),
  brand text,
  model text,
  condition text not null check (condition in ('New', 'Like new', 'Used - good', 'Used - fair', 'For parts')),
  price_cents int not null check (price_cents >= 0),
  negotiable boolean not null default false,
  location text not null,
  description text not null default '',
  includes text,
  flight_hours numeric(7, 1),
  serial_number text,                       -- lets buyers check the item is not reported stolen
  photos text[] not null default '{}',      -- paths in the public 'listings' bucket, under <seller_id>/
  status text not null default 'active' check (status in ('active', 'reserved', 'sold', 'withdrawn', 'removed')),
  seller_declaration_at timestamptz not null default now(),
  views int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.listings (status, created_at desc);

create table public.listing_enquiries (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete cascade,
  buyer_id uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  message text not null check (length(message) between 2 and 2000),
  phone text,
  offer_cents int check (offer_cents is null or offer_cents >= 0),
  emailed boolean not null default false,
  created_at timestamptz not null default now()
);
create index on public.listing_enquiries (listing_id);

create table public.listing_reports (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete cascade,
  reporter_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  reason text not null,
  resolved boolean not null default false,
  created_at timestamptz not null default now()
);

-- Removed listings stay hidden from everyone but admins; the seller cannot restore them.
create or replace function public.guard_listing() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.is_admin() then new.updated_at := now(); return new; end if;
  if tg_op = 'UPDATE' then
    if old.status = 'removed' then raise exception 'This listing was removed by Pilot File'; end if;
    if new.status = 'removed' then raise exception 'Only Pilot File can remove a listing'; end if;
    new.seller_id := old.seller_id;
    new.views := old.views;
  elsif new.status = 'removed' then
    new.status := 'active';
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger guard_listing before insert or update on public.listings for each row execute function public.guard_listing();

alter table public.site_settings enable row level security;
alter table public.listings enable row level security;
alter table public.listing_enquiries enable row level security;
alter table public.listing_reports enable row level security;

create policy "read settings" on public.site_settings for select using (true);
create policy "admin settings" on public.site_settings for all using (public.is_admin()) with check (public.is_admin());

create policy "read listings" on public.listings for select using (
  public.is_admin()
  or (public.can_use_marketplace() and (seller_id = auth.uid() or status in ('active', 'reserved', 'sold'))));
create policy "sell" on public.listings for insert
  with check (public.can_use_marketplace() and auth.uid() is not null and seller_id = auth.uid());
create policy "edit own listing" on public.listings for update
  using (public.is_admin() or (public.can_use_marketplace() and seller_id = auth.uid()))
  with check (public.is_admin() or seller_id = auth.uid());
create policy "delete own listing" on public.listings for delete using (public.is_admin() or seller_id = auth.uid());

create policy "send enquiry" on public.listing_enquiries for insert with check (
  public.can_use_marketplace() and buyer_id = auth.uid()
  and exists (select 1 from public.listings l where l.id = listing_id and l.status in ('active', 'reserved') and l.seller_id <> auth.uid()));
create policy "read enquiries" on public.listing_enquiries for select using (
  public.is_admin() or buyer_id = auth.uid()
  or exists (select 1 from public.listings l where l.id = listing_id and l.seller_id = auth.uid()));

create policy "report listing" on public.listing_reports for insert with check (reporter_id = auth.uid());
create policy "admin reports" on public.listing_reports for all using (public.is_admin()) with check (public.is_admin());

-- A seller can see the names of people who enquired; a buyer can see the seller's name.
create or replace function public.is_my_enquirer(p_user uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.listing_enquiries q join public.listings l on l.id = q.listing_id
                 where q.buyer_id = p_user and l.seller_id = auth.uid());
$$;
create policy "seller sees enquirers" on public.profiles for select using (public.is_my_enquirer(id));

-- Public seller card: first name, region and member-since only.
create or replace function public.listing_seller(p_listing uuid)
returns table (first_name text, region text, member_since timestamptz, verified_pilot boolean)
language sql stable security definer set search_path = public as $$
  select split_part(p.full_name, ' ', 1), p.region, p.created_at,
         exists (select 1 from public.qualifications q where q.user_id = p.id and q.verified)
  from public.listings l join public.profiles p on p.id = l.seller_id
  where l.id = p_listing and public.can_use_marketplace();
$$;

-- Seller contact details go only to buyers who have sent an enquiry.
create or replace function public.listing_contact(p_listing uuid)
returns table (full_name text, email text, phone text)
language sql stable security definer set search_path = public as $$
  select p.full_name, p.email, p.phone
  from public.listings l join public.profiles p on p.id = l.seller_id
  where l.id = p_listing and public.can_use_marketplace()
    and (public.is_admin() or exists (select 1 from public.listing_enquiries q where q.listing_id = l.id and q.buyer_id = auth.uid()));
$$;

create or replace function public.count_listing_view(p_listing uuid) returns void
language sql security definer set search_path = public as $$
  update public.listings set views = views + 1
  where id = p_listing and public.can_use_marketplace() and seller_id is distinct from auth.uid();
$$;

grant execute on function public.feature_on(text), public.can_use_marketplace(), public.listing_seller(uuid) to anon, authenticated;
grant execute on function public.listing_contact(uuid), public.count_listing_view(uuid) to authenticated;

-- Photos: public bucket so listing pages load fast; uploads only into your own folder.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('listings', 'listings', true, 8388608, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "upload own listing photos" on storage.objects for insert
  with check (bucket_id = 'listings' and public.can_use_marketplace() and (storage.foldername(name))[1] = auth.uid()::text);
create policy "manage own listing photos" on storage.objects for delete
  using (bucket_id = 'listings' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
