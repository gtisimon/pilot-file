-- Build Your Own Drone courses (Simon, 2026-12-17/18). Two separate courses, no Basic/Advanced levels.
-- Prices per person incl. VAT. The student keeps the drone, radio, batteries and charger.
-- First dates at least two months out so the kits can be imported (Simon, 2026-12-18). Class of 6.
with c as (
  insert into public.courses (slug, number, title, tagline, summary, audience, requirements, included, bring, outcomes, syllabus_path)
  values
  ('build-your-own-fpv-drone', 6, 'Build Your Own FPV Drone Course',
   'Build it, set it up, fly it, keep it.',
   'A two-day, hands-on course where every student builds a 5-inch (about 250 mm) FPV quad and takes it home with a radio, batteries and a charger. Day 1 is soldering and the build. Day 2 is Betaflight setup, the simulator and first flights at the training field.',
   array['Anyone who wants to understand drones from the inside',
         'FPV beginners who want a good first quad',
         'Pilots who want to repair and maintain their own aircraft',
         'Students, makers and engineers'],
   array['No experience needed: we teach soldering from scratch',
         'Minimum age 16 (under 18s need a parent''s consent)'],
   array['Instructor-led classroom and build sessions',
         'Use of soldering stations, tools, laptops and goggles during the course',
         '5-inch FPV quad kit you keep: frame, F405 flight controller and 55 A ESC stack, 4 motors, analog camera and VTX, ELRS receiver and props',
         'RadioMaster Pocket ELRS transmitter, 2 x 4S LiPo batteries and a balance charger, yours to keep',
         'Course notes, wiring diagrams and checklists to keep',
         'Certificate of completion issued by Focus Air'],
   array['ID or passport', 'Closed shoes, hat, sunscreen and water for field sessions', 'Notebook and pen',
         'A laptop if you have one (Windows or Mac), so your setup is saved on it'],
   array['Name every part of an FPV quad and explain how power and signal flow',
         'Solder signal and power joints to a safe standard',
         'Build a 5-inch quad: frame, motors, ESC, flight controller, receiver, camera and VTX',
         'Configure Betaflight: ports, receiver, modes, motors and failsafe',
         'Set radio and video power within ICASA limits',
         'Fly the quad in Angle mode in line of sight, and short FPV legs with an observer',
         'Repair common crash damage',
         'Fly privately within the Part 101 rules'],
   null),
  ('build-your-own-pixhawk-drone', 7, 'Build Your Own Pixhawk Drone Course',
   'Build an autopilot drone, set it up, fly missions, keep it.',
   'A five-day, hands-on course where every student builds a Pixhawk autopilot drone on an S500 frame and takes it home with a radio, battery and charger. You build and wire it, set it up in ArduPilot, tune it, practise flying and failsafes, and finish by planning and flying an autonomous mission.',
   array['Pilots who want to understand autopilots from the inside',
         'Students, makers and engineers',
         'Companies building or testing custom drones and payloads',
         'Graduates of the FPV build course'],
   array['No drone experience needed: soldering is taught on Day 1',
         'Minimum age 16 (under 18s need a parent''s consent)',
         'The FPV build course is useful but not required'],
   array['Instructor-led classroom, build and field sessions',
         'Use of soldering stations, tools and laptops during the course',
         'Holybro S500 V2 kit you keep: Pixhawk 6C, M10 GPS, PM02 power module, SiK telemetry radios, frame, 4 x 2216 motors, 4 ESCs and 10-inch props',
         'RadioMaster Pocket ELRS transmitter and receiver, 4S 5,000 mAh LiPo and a balance charger, yours to keep',
         'Course notes, wiring diagrams and parameter checklists',
         'Certificate of completion issued by Focus Air'],
   array['ID or passport', 'Closed shoes, hat, sunscreen and water for field sessions', 'Notebook and pen',
         'A Windows laptop if you have one (Mission Planner runs on Windows), so your setup is saved on it'],
   array['Explain what an autopilot adds: GPS, compass, barometer, telemetry and missions',
         'Solder and wire an autopilot drone to a safe standard',
         'Build an S500 airframe with Pixhawk, GPS, power module, receiver and telemetry',
         'Load and configure ArduCopter in Mission Planner, including all calibrations',
         'Set flight modes, failsafes and a geofence, and test them in the air',
         'Tune the drone with AutoTune and read DataFlash logs',
         'Fly confidently in Stabilize, AltHold and Loiter',
         'Plan and fly an autonomous mission'],
   null)
  on conflict (slug) do update set title = excluded.title, tagline = excluded.tagline, summary = excluded.summary,
    audience = excluded.audience, requirements = excluded.requirements, included = excluded.included,
    bring = excluded.bring, outcomes = excluded.outcomes, number = excluded.number
  returning id, slug
)
insert into public.course_levels (course_id, name, days, price_cents, format, extra_outcomes, sort)
select c.id, v.name, v.days, v.price_cents, v.format, array[]::text[], 0
from c join (values
  ('build-your-own-fpv-drone', 'Course', 2, 3000000, 'Day 1 build bench, Day 2 setup, simulator and first flights'),
  ('build-your-own-pixhawk-drone', 'Course', 5, 4000000, 'Days 1-2 build, Day 3 setup and maiden flights, Day 4 tuning, Day 5 missions and final project')
) as v(slug, name, days, price_cents, format) on v.slug = c.slug
where not exists (select 1 from public.course_levels l where l.course_id = c.id and l.name = v.name);

-- First dates (Thu-Fri for FPV, Mon-Fri for Pixhawk; clear of Easter 2027 and public holidays).
insert into public.sessions (level_id, start_date, end_date, capacity, min_students)
select l.id, d.start_date, d.start_date + (l.days - 1), 6, 4
from public.course_levels l
join public.courses c on c.id = l.course_id
join (values
  ('build-your-own-fpv-drone', date '2027-02-25'),
  ('build-your-own-fpv-drone', date '2027-04-22'),
  ('build-your-own-pixhawk-drone', date '2027-03-08'),
  ('build-your-own-pixhawk-drone', date '2027-05-10')
) as d(slug, start_date) on d.slug = c.slug
where not exists (select 1 from public.sessions s where s.level_id = l.id and s.start_date = d.start_date);
