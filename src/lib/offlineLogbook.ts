// Offline-first logbook: entries are saved on the device first, then synced to Supabase when online.
import { supabase, type Tables } from './supabase'

export type Entry = Tables<'logbook_entries'>
type Pending = { op: 'upsert'; entry: Entry }

const cacheKey = (uid: string) => `pf.logbook.${uid}`
const queueKey = (uid: string) => `pf.logbook.queue.${uid}`

const read = <T,>(k: string, fallback: T): T => {
  try { return JSON.parse(localStorage.getItem(k) ?? '') as T } catch { return fallback }
}
const write = (k: string, v: unknown) => localStorage.setItem(k, JSON.stringify(v))

export function cachedEntries(uid: string): Entry[] {
  return read<Entry[]>(cacheKey(uid), []).filter((e) => !e.deleted)
}

export function pendingCount(uid: string) {
  return read<Pending[]>(queueKey(uid), []).length
}

function sortEntries(list: Entry[]) {
  return list.sort((a, b) => (b.flight_date + b.created_at).localeCompare(a.flight_date + a.created_at))
}

/** Saves locally right away and queues the change for upload. */
export function saveEntry(uid: string, entry: Entry) {
  const now = new Date().toISOString()
  const e = { ...entry, user_id: uid, updated_at: now }
  const all = read<Entry[]>(cacheKey(uid), []).filter((x) => x.id !== e.id)
  write(cacheKey(uid), sortEntries([e, ...all]))
  const q = read<Pending[]>(queueKey(uid), []).filter((p) => p.entry.id !== e.id)
  write(queueKey(uid), [...q, { op: 'upsert', entry: e }])
}

/** Logbook time totals. Simulator time is kept apart from flight time, as Part 101 records them separately. */
export function totalsOf(entries: Entry[]) {
  const t = { minutes: 0, flights: 0, bvlos: 0, night: 0, pic: 0, dual: 0, instructor: 0, sim: 0 }
  for (const e of entries) {
    if (e.session_type === 'Simulator') { t.sim += e.minutes; continue }
    t.minutes += e.minutes; t.flights += e.flights
    if (e.operation === 'BVLOS') t.bvlos += e.minutes
    if (e.day_night === 'Night') t.night += e.minutes
    if (e.role === 'PIC') t.pic += e.minutes
    if (e.role === 'Student') t.dual += e.minutes
    if (e.role === 'Instructor') t.instructor += e.minutes
  }
  return t
}

export function deleteEntry(uid: string, entry: Entry) {
  saveEntry(uid, { ...entry, deleted: true })
}

/** Uploads queued changes, then refreshes the local copy from the server. Returns false when offline. */
export async function sync(uid: string): Promise<boolean> {
  if (!navigator.onLine) return false
  const q = read<Pending[]>(queueKey(uid), [])
  if (q.length) {
    const { error } = await supabase.from('logbook_entries').upsert(q.map((p) => p.entry))
    if (error && /signed logbook entry/.test(error.message)) {
      // A signed entry was changed on this device. The server copy wins; upload the rest one by one.
      for (const p of q) await supabase.from('logbook_entries').upsert(p.entry)
    } else if (error) throw error
    write(queueKey(uid), [])
  }
  const { data, error } = await supabase
    .from('logbook_entries')
    .select('*')
    .eq('deleted', false)
    .order('flight_date', { ascending: false })
  if (error) throw error
  write(cacheKey(uid), data)
  return true
}

export function newEntry(uid: string): Entry {
  const now = new Date().toISOString()
  return {
    id: crypto.randomUUID(),
    user_id: uid,
    flight_date: now.slice(0, 10),
    aircraft: '',
    registration: null,
    role: 'PIC',
    location: null,
    operation: 'VLOS',
    day_night: 'Day',
    purpose: null,
    flights: 1,
    minutes: 0,
    remarks: null,
    instructor_name: null,
    instructor_signed: false,
    instructor_licence: null,
    signed_at: null,
    session_type: 'Flight',
    rpa_class: 'Multirotor',
    takeoff_place: null,
    landing_place: null,
    takeoff_time: null,
    landing_time: null,
    deleted: false,
    created_at: now,
    updated_at: now,
  }
}

export function toCsv(entries: Entry[]) {
  const cols: (keyof Entry)[] = ['flight_date', 'session_type', 'aircraft', 'rpa_class', 'registration', 'role', 'takeoff_place', 'takeoff_time', 'landing_place', 'landing_time', 'location', 'operation', 'day_night', 'purpose', 'flights', 'minutes', 'remarks', 'instructor_name', 'instructor_licence', 'instructor_signed', 'signed_at']
  const esc = (v: unknown) => {
    const s = v == null ? '' : String(v)
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  return [cols.join(','), ...entries.map((e) => cols.map((c) => esc(e[c])).join(','))].join('\n')
}
