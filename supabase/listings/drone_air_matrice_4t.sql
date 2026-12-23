-- New DJI Matrice 4T on Buy and sell, sold through the Drone Air shop (quote on request).
-- Run once on the live database after 20261223080000_shop_listings.sql. Facts are from the shop's product page.
insert into public.listings (seller_id, title, category, brand, model, condition, price_cents, location, description, photos, shop_name, shop_url)
select p.id, 'DJI Matrice 4T', 'Drones', 'DJI', 'Matrice 4T', 'New', null, 'Durban',
$$A compact enterprise drone with thermal and visual cameras in one body, for inspections, security and emergency response.

• Cameras: 48 MP wide, 48 MP medium telephoto and 48 MP telephoto
• Thermal: 640 × 512, with a high-resolution mode up to 1280 × 1024, reading −20 °C to 550 °C
• Laser rangefinder: up to about 1.8 km
• Flight time: up to 49 minutes
• Night flying: night scene mode and an infrared light that reaches 100 m
• Positioning: RTK, with obstacle sensing in all directions
• Video link: up to 25 km (O4 Enterprise)

Batteries, a speaker and propeller guards are also in the shop.$$,
  array['https://droneair.co.za/shop/wp-content/uploads/DJI-MATRICE-4T.webp'], 'Drone Air',
  'https://droneair.co.za/shop/product/dji-matrice-4t/'
from public.profiles p
where p.role = 'admin'
  and not exists (select 1 from public.listings where shop_url = 'https://droneair.co.za/shop/product/dji-matrice-4t/')
order by p.created_at limit 1;
