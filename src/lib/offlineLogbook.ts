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

export function deleteEntry(uid: string, entry: Entry) {
  saveEntry(uid, { ...entry, deleted: true })
}

/** Uploads queued changes, then refreshes the local copy from the server. Returns false when offline. */
export async function sync(uid: string): Promise<boolean> {
  if (!navigator.onLine) return false
  const q = read<Pending[]>(queueKey(uid), [])
  if (q.length) {
    const { error } = await supabase.from('logbook_entries').upsert(q.map((p) => p.entry))
    if (error) throw error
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
    deleted: false,
    created_at: now,
    updated_at: now,
  }
}

export function toCsv(entries: Entry[]) {
  const cols: (keyof Entry)[] = ['flight_date', 'aircraft', 'registration', 'role', 'location', 'operation', 'day_night', 'purpose', 'flights', 'minutes', 'remarks', 'instructor_name', 'instructor_signed']
  const esc = (v: unknown) => {
    const s = v == null ? '' : String(v)
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  return [cols.join(','), ...entries.map((e) => cols.map((c) => esc(e[c])).join(','))].join('\n')
}
