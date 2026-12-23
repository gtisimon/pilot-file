-- Buy and sell: listings that send the buyer to a shop (the Drone Air shop) instead of a private seller.
-- Only admins can set a shop link. Shop listings may leave the price empty: the shop quotes on request.

alter table public.listings alter column price_cents drop not null;
alter table public.listings
  add column shop_name text,
  add column shop_url text,
  add constraint listings_shop_url_https check (shop_url is null or shop_url ~ '^https://'),
  add constraint listings_price_or_shop check (price_cents is not null or shop_url is not null);

create or replace function public.guard_listing() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.is_admin() then new.updated_at := now(); return new; end if;
  -- auth.uid() is null for migrations and the service role; RLS keeps signed-out visitors from writing here.
  if auth.uid() is not null then
    if tg_op = 'UPDATE' then
      new.shop_name := old.shop_name;
      new.shop_url := old.shop_url;
    else
      new.shop_name := null;
      new.shop_url := null;
    end if;
    -- Photos hosted elsewhere are for shop listings only; sellers upload theirs.
    if new.shop_url is null and array_to_string(new.photos, ' ') like '%://%' then
      raise exception 'Please upload your photos';
    end if;
  end if;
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
