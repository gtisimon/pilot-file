// What pilots can tick on their profile, and how the pilot directory groups and filters it.

/** Licences and ratings: a job either needs these or it doesn't. */
export const LICENCE_TAGS = ['RPC Multirotor', 'RPC Fixed-wing', 'BVLOS', 'Night'] as const

/** Kinds of work a pilot does. Existing labels must stay as they are: they are stored on profiles. */
export const WORK_TAGS = ['Agriculture', 'Film & media', 'Mapping/Survey', 'Inspections', 'Thermography', 'Security', 'DJI Dock / FlightHub 2', 'Instructor'] as const

type Skilled = { ratings: string[]; headline: string | null }

/** A pilot matches a specialty by ticking one of its tags, or by naming that work in their headline. */
export const SPECIALTIES: { key: string; label: string; tags: string[]; headline: RegExp }[] = [
  { key: 'agri', label: 'Agriculture', tags: ['Agriculture'], headline: /\b(agri\w*|crops?|farm\w*|spraying)\b/i },
  { key: 'film', label: 'Film & media', tags: ['Film & media'], headline: /\b(film\w*|media|video\w*|cinema\w*|photograph\w*)\b/i },
  { key: 'mapping', label: 'Mapping & survey', tags: ['Mapping/Survey'], headline: /\b(mapping|survey\w*|photogrammetry|gis|lidar)\b/i },
  { key: 'inspection', label: 'Inspections & thermal', tags: ['Inspections', 'Thermography'], headline: /\b(inspect\w*|thermal|thermograph\w*)\b/i },
  { key: 'security', label: 'Security & drone docks', tags: ['Security', 'DJI Dock / FlightHub 2'], headline: /\b(security|surveillance|docks?|drone-in-a-box)\b/i },
  { key: 'training', label: 'Instructors', tags: ['Instructor'], headline: /\binstructors?\b/i },
]

export const hasSpecialty = (p: Skilled, key: string) => {
  const s = SPECIALTIES.find((x) => x.key === key)
  return !!s && (p.ratings.some((r) => s.tags.includes(r)) || s.headline.test(p.headline ?? ''))
}

/** Region is free text on the profile ("Durban, KZN"), so recognise each province by name, short form or main towns. */
export const PROVINCES: { name: string; match: RegExp }[] = [
  { name: 'Eastern Cape', match: /eastern cape|gqeberha|port elizabeth|east london|mthatha|makhanda/i },
  { name: 'Free State', match: /free state|bloemfontein|welkom|bethlehem/i },
  { name: 'Gauteng', match: /gauteng|\bgp\b|johannesburg|joburg|\bjhb\b|pretoria|tshwane|midrand|centurion|sandton|soweto/i },
  { name: 'KwaZulu-Natal', match: /kwa-?zulu|\bkzn\b|durban|umhlanga|ballito|pietermaritzburg|richards bay|midlands/i },
  { name: 'Limpopo', match: /limpopo|polokwane|tzaneen/i },
  { name: 'Mpumalanga', match: /mpumalanga|mbombela|nelspruit|emalahleni|witbank|secunda/i },
  { name: 'North West', match: /north[ -]?west|rustenburg|potchefstroom|klerksdorp|mahikeng|mafikeng/i },
  { name: 'Northern Cape', match: /northern cape|kimberley|upington/i },
  { name: 'Western Cape', match: /western cape|cape town|stellenbosch|paarl|\bgeorge\b|knysna|mossel bay/i },
]

export const inProvince = (region: string | null, name: string) =>
  !!region && !!PROVINCES.find((p) => p.name === name)?.match.test(region)
