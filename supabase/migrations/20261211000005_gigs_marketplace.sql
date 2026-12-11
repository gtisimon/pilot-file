-- Gigs marketplace: anyone posts a drone job (shoot, data capture, mapping, inspection); pilots and companies bid.

create table public.gigs (
  id uuid primary key default gen_random_uuid(),
  posted_by uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  title text not null,
  category text not null check (category in ('Photo / video shoot', 'Data capture', 'Survey / mapping', 'Inspection', 'Agriculture', 'Other')),
  description text not null,
  location text not null,
  preferred_date date,
  flexible_date boolean not null default true,
  budget text,
  deliverables text,
  closes_on date,
  status text not null default 'open' check (status in ('open', 'awarded', 'completed', 'cancelled')),
  created_at timestamptz not null default now()
);

create table public.bids (
  id uuid primary key default gen_random_uuid(),
  gig_id uuid not null references public.gigs (id) on delete cascade,
  bidder_id uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  amount_cents int not null check (amount_cents > 0),
  includes_vat boolean not null default true,
  message text not null,
  timeline text,
  company_name text,
  operator_certificate text not null,   -- ROC / UASOC the work will be flown under
  status text not null default 'submitted' check (status in ('submitted', 'accepted', 'declined', 'withdrawn')),
  notified text[] not null default '{}',
  created_at timestamptz not null default now(),
  unique (gig_id, bidder_id)
);

alter table public.gigs enable row level security;
alter table public.bids enable row level security;

-- Helpers run as definer so the gigs and bids policies don't call each other in a loop.
create or replace function public.owns_gig(p_gig uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.gigs where id = p_gig and posted_by = auth.uid());
$$;
create or replace function public.has_bid_on(p_gig uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.bids where gig_id = p_gig and bidder_id = auth.uid());
$$;
create or replace function public.is_my_bidder(p_user uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.bids b join public.gigs g on g.id = b.gig_id where b.bidder_id = p_user and g.posted_by = auth.uid());
$$;

create policy "read open gigs" on public.gigs for select using (
  status = 'open' or posted_by = auth.uid() or public.is_admin()
  or public.has_bid_on(id));
create policy "post gigs" on public.gigs for insert with check (posted_by = auth.uid() and status = 'open');
create policy "owner updates gig" on public.gigs for update using (posted_by = auth.uid() or public.is_admin())
  with check (posted_by = auth.uid() or public.is_admin());
create policy "owner deletes open gig" on public.gigs for delete using ((posted_by = auth.uid() and status = 'open') or public.is_admin());

create policy "place bid" on public.bids for insert with check (
  bidder_id = auth.uid() and status = 'submitted' and notified = '{}'
  and exists (select 1 from public.gigs g where g.id = gig_id and g.status = 'open' and g.posted_by <> auth.uid()));
create policy "bidder reads own bids" on public.bids for select using (bidder_id = auth.uid() or public.is_admin());
create policy "owner reads bids" on public.bids for select using (public.owns_gig(gig_id));
create policy "bidder edits open bid" on public.bids for update
  using (bidder_id = auth.uid() and status = 'submitted')
  with check (bidder_id = auth.uid() and status in ('submitted', 'withdrawn'));

-- A gig owner may see bidders' professional details, but not their contact details until a bid is accepted.
create policy "gig owner sees bidders" on public.profiles for select using (public.is_my_bidder(id));

create or replace function public.accept_bid(p_bid uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v_gig public.gigs;
begin
  select g.* into v_gig from public.gigs g join public.bids b on b.gig_id = g.id where b.id = p_bid for update of g;
  if not found or v_gig.posted_by <> auth.uid() then raise exception 'Only the person who posted this job can accept a bid'; end if;
  if v_gig.status <> 'open' then raise exception 'This job is no longer open'; end if;
  update public.bids set status = 'accepted' where id = p_bid and status = 'submitted';
  if not found then raise exception 'That bid is no longer available'; end if;
  update public.bids set status = 'declined' where gig_id = v_gig.id and id <> p_bid and status = 'submitted';
  update public.gigs set status = 'awarded' where id = v_gig.id;
end $$;
grant execute on function public.accept_bid to authenticated;

-- Contact details are released to both sides only once a bid is accepted.
create or replace function public.gig_contacts(p_gig uuid)
returns table (poster_name text, poster_email text, poster_phone text, pilot_name text, pilot_email text, pilot_phone text, company_name text)
language sql stable security definer set search_path = public as $$
  select pp.full_name, pp.email, pp.phone, bp.full_name, bp.email, bp.phone, b.company_name
  from public.gigs g
  join public.bids b on b.gig_id = g.id and b.status = 'accepted'
  join public.profiles pp on pp.id = g.posted_by
  join public.profiles bp on bp.id = b.bidder_id
  where g.id = p_gig and (g.posted_by = auth.uid() or b.bidder_id = auth.uid() or public.is_admin());
$$;
grant execute on function public.gig_contacts to authenticated;

-- Bid counts for the public list, without exposing bids.
create or replace function public.gig_bid_counts() returns table (gig_id uuid, bids bigint)
language sql stable security definer set search_path = public as $$
  select gig_id, count(*) from public.bids where status in ('submitted', 'accepted') group by gig_id;
$$;
grant execute on function public.gig_bid_counts to anon, authenticated;
