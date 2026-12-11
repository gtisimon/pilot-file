-- Starter content for the free and paid resources library.
-- Free: training lessons, tips, templates and useful links. Paid: three sample premium items
-- with placeholder prices (change them in Admin > Resources). Runs once: skipped if lessons exist.

insert into public.resources (title, kind, category, summary, body, read_minutes, featured, price_cents, external_url, sort)
select * from (values

-- ------------------------------------------------------------------ free training
('Mapping flights: overlap, GSD and height', 'Training', 'Mapping and survey',
 'Plan a mapping flight that produces a clean, accurate model the first time.',
$md$## What you will learn
- How flying height sets your ground sample distance (GSD)
- How much overlap you need for different sites
- Where to put ground control points

## Ground sample distance
GSD is the size of one image pixel on the ground. Smaller is sharper, but it means flying lower, more photos and longer processing.

**GSD (cm/pixel) = sensor width (mm) x height (m) x 100 / (focal length (mm) x image width (pixels))**

Example: a 17.3 mm wide sensor, 12.3 mm lens and 5,280 pixel wide image at 100 m gives about **2.7 cm per pixel**. Halve the height and the GSD halves too.

Rule of thumb for clients:
- Volumes and stockpiles: 2 to 3 cm
- Site progress and orthophotos: 3 to 5 cm
- Large farms and land use: 5 to 10 cm

## Overlap
| Site | Front overlap | Side overlap |
|---|---|---|
| Open ground, roads, quarries | 75% | 65% |
| Buildings and structures | 80% | 70% |
| Crops, bush and forest | 85% | 80% |
| Water edges and sand | 85% | 80% |

Low texture (sand, water, crops) needs more overlap because the software struggles to match points.

## Height above ground, not above take-off
On a slope a fixed height above take-off makes GSD and overlap change across the site. Use terrain follow with a good elevation model, or split the site into blocks.

## Ground control
- At least 5 ground control points (GCPs): one near each corner and one in the middle
- Add 2 or 3 extra **check points** that you do not use in processing, to prove the accuracy
- With RTK or PPK you can use fewer GCPs, but always keep check points

## Light and shutter
- Even light is best. Bright overcast days give the most consistent colour
- Keep the shutter at 1/800 or faster, or slow the aircraft down, to avoid motion blur
- Use a mechanical shutter if your camera has one

## Before you leave site
Check the photo count and look at a few images on the controller. A missed strip is much cheaper to fix on site than to come back for.$md$,
 8, true, 0, null::text, 10),

('Smooth cinematic drone footage', 'Training', 'Film and media',
 'Camera settings and flying technique for footage that looks professional.',
$md$## Camera settings
- **Frame rate:** 25 fps for South African broadcast and most online work. 50 fps if you want to slow it down later
- **Shutter:** about double the frame rate (1/50 at 25 fps, 1/100 at 50 fps). This gives natural motion blur
- **ND filters:** in daylight you need them to keep that slow shutter. Start with ND16 or ND32 on a sunny day
- **Colour:** shoot a flat or log profile if you will colour grade; use a normal profile if the client needs files straight away
- **White balance:** set it manually so it does not shift mid-shot

## Flying
- Switch to cine or tripod mode for slow, controlled moves
- Move one or two sticks at a time, smoothly, and hold the move for at least 10 seconds
- Start every shot 2 seconds before the action and end 2 seconds after

## Five moves every client wants
1. **Reveal:** start behind an object (a tree line, a roof) and rise or push forward to show the subject
2. **Orbit:** circle the subject at a steady speed and distance
3. **Fly-through push:** slow forward move towards the subject
4. **Top-down:** camera straight down, slowly rising or rotating
5. **Tracking:** follow a car, boat or person from the side

## Parallax makes it look big
Movement looks cinematic when something is in the foreground. Fly close to (safe) foreground objects so the background moves more slowly.

## Safety on set
Brief the crew before you fly. Agree who calls cut, and keep the people you are filming outside your safety distance unless your operation allows it.$md$,
 6, true, 0, null, 11),

('Inspection flying near structures', 'Training', 'Inspection',
 'Fly close to towers, roofs and solar plants without losing control or missing defects.',
$md$## Plan the job
- Get drawings or a site walk-through. Mark guy wires, cables and antennas
- Agree what the client needs: every bolt, or a general condition report?
- Decide the standoff distance before you fly, not on the day

## Steel and magnetic interference
Large steel structures upset the compass. If the aircraft switches to ATTI mode (no GPS hold) it will drift with the wind.
- Calibrate the compass away from steel, vehicles and rebar
- Practise flying in ATTI mode in an open field so it does not surprise you
- Approach slowly and stop if the heading starts to jump

## Thin wires
Obstacle sensors often cannot see wires, guy ropes and thin branches. Treat them as invisible.

## Systematic capture
- Work top to bottom, one face at a time
- Overlap photos so every part is seen twice
- Take a wide "where am I" photo before each set of close-ups
- Name or tag photos by structure and face as you go

## Solar plants with thermal
- Fly when the sun is strong: at least about 600 W/m2 on the panels, so faults show up
- Keep the camera near perpendicular to the panels, and avoid reflections of the sun and sky
- Record time, irradiance and air temperature with the images

## Reporting
Give each defect a number, a photo, the location and a severity. Clients act on clear reports, not on folders of raw images.$md$,
 7, false, 0, null, 12),

('Emergency procedures to rehearse', 'Training', 'Safety',
 'What to do in the first ten seconds when something goes wrong.',
$md$Know these by heart. Practise them in an open field.

## Loss of control link
1. Do not panic. Note the time and the aircraft's last position
2. Point the controller antennas at the aircraft and move to a clear spot
3. The aircraft should start its failsafe (return to home or land). Check the return height is above all obstacles before every flight
4. Warn people near the expected path

## Low battery or battery warning
- Bring it home straight away. Do not "finish the last line"
- If it will not make it back, land in the nearest safe open spot and walk to fetch it

## Compass or GPS error
- Switch your mind to manual flying: the aircraft may drift
- Climb above obstacles if safe, fly gently back and land

## Fly-away
- Try the return-to-home command and changing flight mode
- If it keeps going, note its direction and height, warn people and, near an aerodrome, tell air traffic control at once

## Person or vehicle enters your area
- Hold position or move the aircraft away from them
- Land if they do not leave

## Battery fire
- Keep people back. Do not breathe the smoke
- Let it burn out on a non-flammable surface, or smother with sand
- Carry a fire-proof bag and a bucket of sand to every job

## After any incident
Write it down in your logbook remarks the same day. Check whether it must be reported to SACAA under your operation's procedures.$md$,
 5, false, 0, null, 13),

-- ------------------------------------------------------------------ tips
('Ten tips for your first paid drone job', 'Tips', 'Business',
 'Small things that make a client book you again.',
$md$1. **Confirm the brief in writing:** what, where, when, the deliverables and the deadline
2. **Visit or Google Earth the site first.** Know the obstacles and where you will take off
3. **Check the airspace and permissions** before you quote, not on the day
4. **Charge every battery the night before** and pack spares for props and SD cards
5. **Arrive early.** Set up calmly and brief anyone on site
6. **Shoot more than the brief.** A few extra angles cost nothing and make you look good
7. **Back up the cards before you leave** the site
8. **Deliver on time,** with a short note on what is included
9. **Send the invoice with the delivery.** Late invoices get paid late
10. **Ask for a review and a referral** while the client is happy$md$,
 3, false, 0, null, 20),

('Flying in South African summer', 'Tips', 'Safety',
 'Heat, afternoon storms and coastal wind.',
$md$- **Fly early.** Mornings are calmer, cooler and the light is better
- **Afternoon storms** build fast on the Highveld and in KZN. Watch the sky and the radar, and be packed up before the first lightning
- **Coastal wind** picks up during the day and can change quickly when a front comes through. Check the forecast gusts, not just the average
- **Hot batteries** lose capacity and age faster. Keep them in the shade or a cooler box (not a fridge) and let them cool before charging
- **Hot screens** dim and shut down. Use a sun hood and keep the phone out of direct sun
- **Hydrate.** A dehydrated pilot makes poor decisions$md$,
 2, false, 0, null, 21),

('Read a METAR in 60 seconds', 'Tips', 'Weather',
 'Decode an airport weather report before you fly nearby.',
$md$Example: `METAR FALE 110800Z 22012KT 9999 FEW020 24/18 Q1016 NOSIG`

| Part | Meaning |
|---|---|
| FALE | The airport code (King Shaka International) |
| 110800Z | Day 11, 08:00 UTC (10:00 in South Africa) |
| 22012KT | Wind from 220 degrees at 12 knots (about 22 km/h) |
| 9999 | Visibility 10 km or more |
| FEW020 | A few clouds at 2,000 feet |
| 24/18 | Temperature 24 C, dew point 18 C |
| Q1016 | Pressure 1016 hPa |
| NOSIG | No significant change expected |

Watch for **G** after the wind speed (for example 22012G25KT means gusting to 25 knots) and weather codes like **RA** (rain), **TS** (thunderstorm) and **BR** or **FG** (mist or fog).$md$,
 2, false, 0, null, 22),

-- ------------------------------------------------------------------ templates
('Site risk assessment template', 'Template', 'Safety',
 'Copy this into your job file and fill it in before every job.',
$md$**Job:** ____________ **Date:** ________ **Pilot:** ____________

## Site
- Address and GPS: ____________
- Take-off and landing area: ____________
- Alternate landing area: ____________

## Airspace
- Nearest aerodrome and distance: ____________
- Controlled or restricted airspace? Approvals needed: ____________
- NOTAMs checked (time): ____________

## Hazards
| Hazard | Risk (L/M/H) | Control |
|---|---|---|
| People and public access | | |
| Power lines and cables | | |
| Roads and vehicles | | |
| Trees, towers, buildings | | |
| Wildlife and birds | | |
| Radio or magnetic interference | | |
| Weather | | |

## Emergency
- Nearest hospital: ____________
- Site contact name and phone: ____________
- Fire extinguisher and first aid kit on site: yes / no

**Go / no-go decision and time:** ____________ **Signature:** ____________$md$,
 2, false, 0, null, 30),

('Client brief and job sheet template', 'Template', 'Business',
 'Capture everything you need from a client in one page.',
$md$**Client:** ____________ **Contact:** ____________ **Phone and email:** ____________

## The job
- Type: photo / video / mapping / inspection / other
- Site address and access: ____________
- Preferred date and backup date: ____________
- What is the footage or data for? ____________

## Deliverables
- Format (stills, 4K video, orthophoto, 3D model, report): ____________
- Resolution or accuracy needed: ____________
- Delivery method and deadline: ____________

## Permissions
- Landowner permission: yes / no
- Airspace approval needed: yes / no
- People on site who must be briefed: ____________

## Price
- Quote reference: ____________
- Deposit received: ____________

**Signed off by client:** ____________ **Date:** ________$md$,
 2, false, 0, null, 31),

-- ------------------------------------------------------------------ useful links
('SACAA: drones (RPAS)', 'Link', 'Rules and authorities',
 'The regulator. Part 101 regulations, licensing, aircraft registration and operator certificates.', '', null, false, 0, 'https://www.caa.co.za', 40),
('South African Weather Service', 'Link', 'Weather',
 'Forecasts, warnings and aviation weather.', '', null, false, 0, 'https://www.weathersa.co.za', 41),
('ATNS: air traffic and navigation services', 'Link', 'Rules and authorities',
 'Air traffic services and aeronautical information, including NOTAMs.', '', null, false, 0, 'https://www.atns.com', 42),
('Windy: wind and gust forecast map', 'Link', 'Weather',
 'Hour-by-hour wind, gusts and rain on a map. Handy for picking a flying window.', '', null, false, 0, 'https://www.windy.com', 43),
('Information Regulator (POPIA)', 'Link', 'Rules and authorities',
 'Your duties when your photos and video capture people or private property.', '', null, false, 0, 'https://inforegulator.org.za', 44),

-- ------------------------------------------------------------------ paid (sample prices)
('Photogrammetry workflow masterclass notes', 'Training', 'Mapping and survey',
 'From flight plan to client-ready orthophoto, DSM and volumes, step by step.',
$md$A 30-page workflow guide used on our Survey Mapping course, written for pilots who already fly mapping missions and want accurate, repeatable results.

**Inside:** planning by accuracy target, GCP and check point layout, RTK and PPK in practice, processing settings, accuracy reports, volume calculations and what to put in the client report.

*Buy once and it stays in your account.*$md$,
 25, true, 29500, null, 50),

('Drone business starter pack', 'Template', 'Business',
 'Quote template, job terms, pricing guide and job pack to run a professional drone business.',
$md$Everything we wish we had when we started taking paid work.

**Inside:** a quote template, short job terms to send with every quote, a pricing guide with day rates and what to charge for editing and processing, a job pack checklist and an invoice layout.

*Buy once and it stays in your account.*$md$,
 15, false, 49500, null, 51),

('Thermal solar inspection field guide', 'Training', 'Inspection',
 'Plan, fly and report solar PV thermal inspections that clients trust.',
$md$A practical field guide to thermal inspection of rooftop and utility-scale solar plants.

**Inside:** conditions and timing, camera settings, flight patterns, common defects and what they look like, severity grading and a sample report layout.

*Buy once and it stays in your account.*$md$,
 20, false, 35000, null, 52)

) as r(title, kind, category, summary, body, read_minutes, featured, price_cents, external_url, sort)
where not exists (select 1 from public.resources where kind = 'Training');

-- Full content of the paid items (only buyers and admins can read it).
insert into public.resource_locked (resource_id, body)
select r.id, c.body from (values

('Photogrammetry workflow masterclass notes',
$md$## 1. Start from the accuracy the client needs
Ask what the data will be used for. A stockpile volume for a monthly report, a design survey and a marketing orthophoto need very different effort.

| Use | Typical accuracy | Method |
|---|---|---|
| Visual orthophoto | 10 to 50 cm | GNSS only |
| Progress and volumes | 3 to 5 cm | RTK or GCPs |
| Engineering design | 2 to 3 cm | RTK plus GCPs and check points |

Accuracy can never be better than about 1 to 3 times your GSD. Plan the height from the accuracy, not the other way round.

## 2. Ground control layout
- Put GCPs around the edge and some inside, never all in a line
- On long corridors (roads, pipelines) place pairs every 300 to 500 m, alternating sides
- Use targets at least 10 times your GSD across
- Measure each GCP twice on separate occupations and average them

## 3. RTK and PPK
- RTK corrects positions live and needs a steady link to a base or network
- PPK corrects after the flight with base station logs, so link drop-outs do not matter
- Either way, keep 2 or 3 independent check points to prove the result

## 4. Processing settings
- Align photos at high quality; only drop quality for very large jobs
- Mark GCPs on at least 6 to 8 photos each
- Read the alignment report: reprojection error under about 1 pixel is healthy
- Build the dense cloud, then the DSM, then the orthophoto from the DSM

## 5. Volumes
- Define the base surface carefully: a flat plane, a triangulated base around the toe, or a previous survey
- Report the method with the number; two methods can differ by several percent
- Exclude vehicles and machinery from the surface

## 6. The client report
Include the date, equipment, GSD, control used, check point errors (RMSE), coordinate system and any limits of the data. A one-page accuracy summary builds trust and wins repeat work.$md$),

('Drone business starter pack',
$md$## Quote template
**Quote number** | **Date** | **Valid for 30 days**

| Item | Qty | Rate | Amount |
|---|---|---|---|
| Call-out and site setup | 1 | | |
| Flight time (per half day) | | | |
| Editing or processing | | | |
| Travel (per km beyond 50 km) | | | |
| **Total excluding VAT** | | | |

Payment: 50% deposit to book the date, balance on delivery.

## Short job terms (send with every quote)
1. Flights depend on weather, airspace approval and site safety. We may postpone at no cost to either party
2. The client confirms they have the right to let us fly over and film the site
3. Deliverables are licensed to the client for the purpose in the brief; we may use them in our portfolio unless agreed otherwise
4. Postponement by the client less than 48 hours before the job is charged at 50%
5. Our liability is limited to the value of the job, except where the law does not allow this

## Pricing guide
- Know your day cost: insurance, aircraft wear, software, vehicle and your time
- Price by the result, not the flight time: a 20-minute flight can be a day of processing
- Charge separately for rush delivery, raw files and extra revisions
- Review your prices every year

## Job pack checklist
- Aircraft, batteries (charged), controller, tablet
- Props and spares, landing pad, cones and signs
- Logbook, licences, ROC/OC documents and insurance certificate
- First aid kit, fire extinguisher, fire-proof battery bag
- Site risk assessment and client brief

## Invoice layout
Your company name and registration, VAT number (if registered), client name and VAT number, invoice number and date, job reference, line items, VAT, total, bank details and payment terms.$md$),

('Thermal solar inspection field guide',
$md$## Conditions
- Irradiance at least about 600 W/m2 on the panel plane, steady (no passing clouds)
- Low wind; wind cools panels and hides faults
- Plant operating normally (not curtailed) for at least 15 minutes before you fly

## Camera settings
- Set emissivity for glass (about 0.85) and record air temperature and humidity
- Use a fixed temperature span across the flight so images compare
- Fly at a height that gives at least 3 x 3 thermal pixels per cell

## Flight patterns
- Fly along the rows with the camera tilted to avoid reflecting the sun or sky
- Plan each block as a separate mission so the report matches the plant layout

## Common defects
| Defect | Looks like | Severity |
|---|---|---|
| Hot spot in one cell | Small, very hot point | Medium to high |
| Bypass diode active | One third of a module warmer, in a stripe | Medium |
| Whole module hot | Uniformly warmer module | Check string, could be open circuit |
| String off | Whole string warmer than neighbours | High (production loss) |
| Soiling and shading | Irregular warm patches | Low, clean and recheck |
| Cracked glass | Pattern following the crack | High |

## Reporting
For each defect: ID, block, row and module position, thermal and visual image, temperature difference to neighbours, likely cause and recommended action. End with a summary table by severity and an estimate of production impact where you can.$md$)

) as c(title, body)
join public.resources r on r.title = c.title
on conflict (resource_id) do nothing;
