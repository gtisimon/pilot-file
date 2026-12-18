-- 2026-12-18: Advanced (5-day) prices raised to market level, incl. VAT.
-- Film & Media, Survey Mapping & Inspections, Drone Care: R14,500. Drone Dock Operations: R18,500.
-- Basic (2-day) stays R7,500. Already applied to the live project on 2026-12-18.
update public.course_levels l
   set price_cents = case when c.slug = 'drone-dock-operations' then 1850000 else 1450000 end
  from public.courses c
 where c.id = l.course_id
   and l.name = 'Advanced'
   and c.slug in ('film-and-media', 'survey-mapping-inspections', 'drone-dock-operations', 'drone-care-maintenance');
