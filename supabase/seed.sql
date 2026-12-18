-- Course catalogue from the Drone Short Courses brochure and syllabi (prices VAT inclusive, in cents).
-- Safe to re-run: it upserts by slug.

with c as (
  insert into public.courses (slug, number, title, tagline, summary, audience, requirements, included, bring, outcomes, syllabus_path)
  values
  ('drone-intro', 1, 'Drone Intro Course',
   'One day in class, one day in the field. The right way to start flying.',
   'A two-day introduction for anyone who has never flown, or who owns a drone and wants to fly it safely and legally. Day 1 is in the classroom. Day 2 is hands-on flying with an instructor. Credited in full against your Focus Air RPC course if you go on to do your pilot licence.',
   array['Complete beginners and new drone owners',
         'Anyone deciding whether a drone career or the full pilot licence (RPC) is for them',
         'Staff who need a working understanding of drones before a company programme starts'],
   array['No experience needed', 'Minimum age 16 (under 18s need a guardian''s consent)'],
   array['Instructor-led classroom and practical sessions',
         'Use of training aircraft, controllers and batteries for all practical sessions',
         'Course notes and checklists to keep', 'Certificate of completion issued by Focus Air'],
   array['ID or passport', 'Closed shoes, hat, sunscreen and water for field sessions', 'Notebook and pen'],
   array['Explain how a multirotor drone flies and what each main component does',
         'Describe the rules for flying privately in South Africa and when a licence and operating certificate are needed',
         'Check airspace and weather and decide whether it is safe to fly',
         'Charge, handle and store flight batteries safely',
         'Carry out a pre-flight inspection and fly basic manoeuvres under instructor supervision',
         'Know what to do when something goes wrong: low battery, lost signal, loss of orientation'],
   '1-drone-intro-course-syllabus.pdf'),
  ('film-and-media', 2, 'Film & Media Course',
   'From shaky clips to footage a client will pay for.',
   'Aerial photography and video taught by a working aerial film crew. The Basic course gets you shooting clean, well-exposed footage. The Advanced course takes you through a full production: planning, shooting as a crew, and post-production.',
   array['Photographers, videographers and content creators adding aerial work',
         'Estate agents, lodges, event and marketing teams who shoot their own content',
         'Licensed pilots who want to work on film and commercial sets (Advanced)'],
   array['Basic: you can already take off, hover and land confidently (the Drone Intro Course covers this)',
         'Advanced: regular flying experience. A Remote Pilot Certificate is recommended and is required for anyone who intends to shoot commercially'],
   array['Instructor-led classroom and practical sessions',
         'Use of training aircraft, controllers and batteries for all practical sessions',
         'Course notes and checklists to keep', 'Certificate of completion issued by Focus Air'],
   array['ID or passport', 'Closed shoes, hat, sunscreen and water for field sessions', 'Notebook and pen',
         'A laptop for the editing sessions', 'A portable drive or spare SD cards'],
   array['Set shutter, ISO, aperture, frame rate and white balance manually and choose the right ND filter',
         'Set up the gimbal and controller for smooth movement',
         'Plan a shoot with a shot list, a recce and a sun-position check',
         'Fly the core cinematic shots repeatably',
         'Capture RAW photos, bracketed exposures and panoramas',
         'Manage cards and backups and produce a short edited, colour-corrected clip'],
   '2-film-and-media-course-syllabus.pdf'),
  ('survey-mapping-inspections', 3, 'Survey, Mapping & Inspections Course',
   'Fly it, process it, deliver it.',
   'How to turn drone flights into maps, models, measurements and inspection reports a client can use. Taught by an operator that does this work commercially.',
   array['Surveyors, engineers, GIS and construction staff', 'Mining, quarry, agricultural and facilities teams',
         'Solar, power and telecoms maintenance teams', 'Licensed pilots moving into technical work'],
   array['Basic: you can already fly a drone confidently (the Drone Intro Course covers this)',
         'Advanced: regular flying experience. A Remote Pilot Certificate is recommended and is required for anyone who intends to do this work commercially'],
   array['Instructor-led classroom and practical sessions',
         'Use of training aircraft, controllers and batteries for all practical sessions',
         'Course notes and checklists to keep', 'Certificate of completion issued by Focus Air',
         'Sample datasets to keep', 'Use of processing software during the course'],
   array['ID or passport', 'Closed shoes, hat, sunscreen and water for field sessions', 'Notebook and pen',
         'A laptop that can run photogrammetry software (16 GB RAM or more and a dedicated graphics card are recommended)',
         'A portable drive'],
   array['Explain how photogrammetry works and what controls accuracy',
         'Calculate ground sampling distance and plan overlap, height and speed for a mapping flight',
         'Explain when ground control points, RTK or PPK are needed',
         'Plan and fly an automated mapping mission',
         'Process a dataset into an orthomosaic and surface model and take distance, area and volume measurements',
         'Carry out a systematic visual inspection of a structure'],
   '3-survey-mapping-and-inspections-course-syllabus.pdf'),
  ('drone-dock-operations', 4, 'Drone Dock Operations Course',
   'Drone-in-a-box, from first login to a running operation.',
   'Remote, automated drone operations using the DJI Dock and FlightHub 2. The Basic course trains remote operators to plan, schedule and monitor missions. The Advanced course adds site survey, installation, commissioning, maintenance and the operating framework around a dock.',
   array['Security companies and control-room operators',
         'Mines, solar plants, estates, ports and construction sites planning a dock',
         'Operators and technicians who will install and support docks (Advanced)',
         'Managers who need to scope and budget a dock programme'],
   array['Basic: comfortable with computers and web applications. Drone experience helps but is not required',
         'Advanced: drone flying experience. A Remote Pilot Certificate is recommended'],
   array['Instructor-led classroom and practical sessions',
         'Use of training aircraft, controllers and batteries for all practical sessions',
         'Course notes and checklists to keep', 'Certificate of completion issued by Focus Air',
         'Access to a training dock and a FlightHub 2 training project during the course',
         'Site-survey and commissioning checklists (Advanced)'],
   array['ID or passport', 'Closed shoes, hat, sunscreen and water for field sessions', 'Notebook and pen',
         'A laptop with the Chrome browser'],
   array['Describe the parts of a dock system and what each does',
         'Navigate FlightHub 2: projects, members, devices and the map',
         'Create waypoint, area and linear routes',
         'Schedule immediate, timed and recurring tasks',
         'Monitor a live mission and take manual control when needed',
         'Respond correctly to weather, link-loss and other alarms',
         'Retrieve, annotate and share captured media',
         'Explain what South African regulations require before a dock can operate'],
   '4-drone-dock-operations-course-syllabus.pdf'),
  ('drone-care-maintenance', 5, 'Drone Care & Basic Maintenance Course',
   'Look after the aircraft and it will look after the job.',
   'A practical course on keeping a drone airworthy between services: batteries, firmware, cleaning, inspection, calibration, storage and record-keeping. The Basic course covers the essentials in two days; the Advanced course adds three days of deeper maintenance work and a final project.',
   array['Drone owners and pilots', 'Companies running their own drone fleet',
         'Field crews working in dust, heat, humidity or at the coast'],
   array['No experience needed'],
   array['Instructor-led classroom and practical sessions',
         'Use of training aircraft, controllers and batteries for all practical sessions',
         'Course notes and checklists to keep', 'Certificate of completion issued by Focus Air',
         'Care checklist, battery log and maintenance log templates'],
   array['ID or passport', 'Closed shoes, hat, sunscreen and water for field sessions', 'Notebook and pen'],
   array['Explain what a user may do themselves and what must go to a service centre or licensed technician',
         'Charge, store, transport and retire flight batteries safely and read battery health data',
         'Update firmware on aircraft, controller and batteries in the right order, at the right time',
         'Clean and inspect airframe, motors, propellers, gimbal, lens and sensors',
         'Know when compass, IMU, gimbal and vision calibrations are needed and how to do them',
         'Store and transport a drone correctly', 'Keep battery and maintenance records'],
   '5-drone-care-and-basic-maintenance-course-syllabus.pdf')
  on conflict (slug) do update set title = excluded.title, tagline = excluded.tagline, summary = excluded.summary,
    audience = excluded.audience, requirements = excluded.requirements, included = excluded.included,
    bring = excluded.bring, outcomes = excluded.outcomes, number = excluded.number, syllabus_path = excluded.syllabus_path
  returning id, slug
)
insert into public.course_levels (course_id, name, days, price_cents, format, extra_outcomes, sort)
select c.id, v.name, v.days, v.price_cents, v.format, v.extra, v.sort
from c join (values
  ('drone-intro', 'Course', 2, 345000, 'Day 1 classroom, Day 2 field', array[]::text[], 0),
  ('film-and-media', 'Basic', 2, 750000, 'Day 1 classroom, Day 2 field and edit', array[]::text[], 0),
  ('film-and-media', 'Advanced', 5, 1450000, 'Basic programme plus cinema workflow, a crew production day and post-production',
    array['Shoot in Log and RAW formats and expose with histogram, zebras and false colour',
          'Fly complex combined-axis moves and use parallax and long lenses deliberately',
          'Work as pilot or camera operator in a dual-operator crew',
          'Work on a professional set: call sheets, crew roles, communication and safety',
          'Plan the permissions, insurance and compliance for a commercial shoot',
          'Grade Log footage, finish a short film and build a showreel',
          'Quote, price and license aerial work'], 1),
  ('survey-mapping-inspections', 'Basic', 2, 750000, 'Day 1 classroom, Day 2 field and processing', array[]::text[], 0),
  ('survey-mapping-inspections', 'Advanced', 5, 1450000, 'Basic programme plus advanced survey, inspections and a capstone deliverable',
    array['Run RTK and PPK workflows and report accuracy against independent checkpoints',
          'Plan corridor, oblique and facade missions for 3D models',
          'Produce terrain models, contours, cut-and-fill and stockpile volumes and export to CAD and GIS',
          'Explain when LiDAR or multispectral sensors are the better tool',
          'Set up a thermal camera correctly and plan a thermal inspection',
          'Inspect solar plants, roofs, power lines, towers and structures safely'], 1),
  ('drone-dock-operations', 'Basic', 2, 750000, 'Day 1 classroom, Day 2 hands-on with the dock', array[]::text[], 0),
  ('drone-dock-operations', 'Advanced', 5, 1850000, 'Basic programme plus site survey, commissioning, maintenance and a capstone design',
    array['Survey a site for GNSS, radio, obstacles, power, network and security',
          'Describe mounting, earthing, power and network installation requirements',
          'Follow a commissioning workflow from power-on to first automated flight',
          'Use the platform''s advanced functions: live-stream forwarding, cloud mapping, thermal tasks and multi-dock management',
          'Design mission sets for security, inspection and progress-monitoring scenarios',
          'Carry out scheduled dock maintenance and manage firmware'], 1),
  ('drone-care-maintenance', 'Basic', 2, 750000, 'Day 1 classroom, Day 2 hands-on workshop', array[]::text[], 0),
  ('drone-care-maintenance', 'Advanced', 5, 1450000, 'Basic programme plus three days of advanced maintenance and repair work and a final project', array[]::text[], 1)
) as v(slug, name, days, price_cents, format, extra, sort) on v.slug = c.slug
where not exists (select 1 from public.course_levels l where l.course_id = c.id and l.name = v.name);

-- Sample dates (placeholders for Simon to edit in admin). Only added when a level has no sessions yet.
insert into public.sessions (level_id, start_date, end_date, notes)
select l.id, d.start_date, d.start_date + (l.days - 1), 'Sample date: edit or delete in admin'
from public.course_levels l
join public.courses c on c.id = l.course_id
cross join lateral (values
  (date '2027-01-18' + (c.number * 7) + (l.sort * 2)),
  (date '2027-02-15' + (c.number * 7) + (l.sort * 2))
) as d(start_date)
where not exists (select 1 from public.sessions s where s.level_id = l.id);

-- Free public resources.
insert into public.resources (title, category, summary, body, sort)
select * from (values
  ('Pre-flight checklist', 'Checklists', 'A field checklist to run before every flight.',
   E'## Before you leave\n- Batteries charged, including controller and phone or tablet\n- Firmware up to date and the same on every battery\n- Props, spare props and a landing pad packed\n- Airspace checked for the site and time\n- Permissions from the landowner\n\n## On site\n- Walk the site: obstacles, people, power lines, roads\n- Check wind, gusts, rain and visibility\n- Inspect airframe, arms, props and gimbal\n- Compass and GPS healthy, enough satellites\n- Return-to-home height set above the tallest obstacle\n- Brief anyone helping you: who calls the abort\n\n## Take-off\n- Hover at eye level for 10 seconds and check controls\n- Confirm the home point is recorded', 0),
  ('Battery safety guide', 'Guides', 'Charging, storage, transport and disposal of LiPo flight batteries.',
   E'## Charging\n- Charge on a non-flammable surface and never leave batteries unattended\n- Let a hot battery cool before charging\n\n## Storage\n- Store at about 50 to 60 percent charge\n- Keep at room temperature, away from direct sun\n\n## Retire a battery when\n- It is swollen, dented or punctured\n- Cell voltages drift apart\n- Flight time drops sharply\n\n## Transport\n- Carry batteries in a fire-resistant bag\n- On aircraft, batteries go in hand luggage, within the airline''s limits', 1),
  ('South African drone rules in plain language', 'Regulations', 'When you need an RPC, a UASOC and aircraft registration.',
   E'Drone flying in South Africa is regulated by SACAA under Part 101 of the Civil Aviation Regulations.\n\n- **Private flying** is allowed within strict limits: away from people, roads, aerodromes and restricted areas, within visual line of sight and below the height limit.\n- **Commercial work** (anything you are paid for) needs a Remote Pilot Certificate (RPC), a registered aircraft and an operator holding a ROC/UASOC.\n- Always check the current regulations on the SACAA website before you fly. This page is a summary, not legal advice.', 2),
  ('Weather go / no-go', 'Checklists', 'Quick limits to decide whether to fly.',
   E'- Wind above the aircraft''s rated limit, or gusting: no-go\n- Rain, fog or low cloud: no-go\n- Temperature outside the battery''s range: no-go\n- Strong sun glare on the screen: plan around it\n- Thunderstorms within 10 km: no-go', 3)
) as r(title, category, summary, body, sort)
where not exists (select 1 from public.resources);

-- Checklists get their own type in the resources library.
update public.resources set kind = 'Checklist' where category = 'Checklists' and kind = 'Guide';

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
