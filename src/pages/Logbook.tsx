import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { supabase } from '../lib/supabase'
import { cachedEntries, deleteEntry, newEntry, pendingCount, saveEntry, sync, toCsv, totalsOf, type Entry } from '../lib/offlineLogbook'
import { fmtDate, hours } from '../lib/format'
import { Alert, Badge, Button, ButtonLink, Card, Empty, Field, Input, PageTitle, PageHero, Select, Textarea } from '../components/ui'

const PRINT_EVERY_DAYS = 90

export default function Logbook() {
  const { profile } = useAuth()
  const uid = profile!.id
  const [entries, setEntries] = useState<Entry[]>(() => cachedEntries(uid))
  const [pending, setPending] = useState(() => pendingCount(uid))
  const [editing, setEditing] = useState<Entry | null>(null)
  const [status, setStatus] = useState('')
  const [lastPrint, setLastPrint] = useState<string | null | undefined>()

  const refresh = () => { setEntries(cachedEntries(uid)); setPending(pendingCount(uid)) }
  async function doSync() {
    try {
      const ok = await sync(uid)
      setStatus(ok ? '' : 'Offline. Your flights are saved on this device and will upload when you are back online.')
    } catch (e) {
      setStatus('Could not sync: ' + (e instanceof Error ? e.message : 'unknown error'))
    }
    refresh()
  }
  useEffect(() => {
    doSync()
    supabase.from('logbook_prints').select('printed_at').order('printed_at', { ascending: false }).limit(1)
      .then(({ data }) => setLastPrint(data?.[0]?.printed_at ?? null))
    const on = () => doSync()
    window.addEventListener('online', on)
    return () => window.removeEventListener('online', on)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid])

  const t = totalsOf(entries)
  const daysSincePrint = lastPrint ? Math.floor((Date.now() - new Date(lastPrint).getTime()) / 86400000) : null
  const unprinted = entries.filter((e) => !lastPrint || e.created_at > lastPrint).length
  const printDue = entries.length > 0 && unprinted > 0 && (daysSincePrint === null || daysSincePrint >= PRINT_EVERY_DAYS - 7)

  function exportCsv() {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([toCsv(entries)], { type: 'text/csv' }))
    a.download = `pilot-file-logbook-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
  }

  if (editing) return <EntryForm entry={editing} aircraft={[...new Set(entries.map((e) => e.aircraft))]} onDone={(e) => {
    if (e) saveEntry(uid, e)
    setEditing(null); refresh(); if (e) doSync()
  }} onDelete={(e) => { deleteEntry(uid, e); setEditing(null); refresh(); doSync() }} />

  return (
    <>
      <PageHero eyebrow="SACAA Part 101" title="My logbook" sub="Remote pilot logbook kept to SACAA Part 101 (regulation 101.03.7). Free, private and works offline."
        action={<div className="flex flex-wrap gap-2"><ButtonLink to="/logbook/print" variant="light">Print logbook</ButtonLink><Button variant="light" onClick={exportCsv} disabled={!entries.length}>Export CSV</Button><Button variant="accent" onClick={() => setEditing(newEntry(uid))}>+ Log a flight</Button></div>} />
      {printDue && lastPrint !== undefined && (
        <div className="mb-4"><Alert kind="warn">
          <b>Time to print your logbook.</b> SACAA requires electronic logbooks to be printed at least every 90 days and filed in a binder.
          {daysSincePrint === null ? ' You have not printed it yet.' : ` Last printed ${daysSincePrint} days ago.`} <Link to="/logbook/print" className="font-semibold underline">Print now</Link>
        </Alert></div>
      )}
      {status && <div className="mb-4"><Alert kind="warn">{status}</Alert></div>}
      {pending > 0 && <p className="mb-4 text-sm text-amber-700">{pending} change{pending > 1 ? 's' : ''} waiting to upload.</p>}

      <div className="mb-6 grid grid-cols-2 overflow-hidden rounded-2xl bg-navy-900 text-white shadow-lift sm:grid-cols-4 lg:grid-cols-7">
        {[['Total flight', hours(t.minutes)], ['Flights', String(t.flights)], ['PIC', hours(t.pic)], ['Dual (student)', hours(t.dual)], ['BVLOS', hours(t.bvlos)], ['Night', hours(t.night)], ['Simulator', hours(t.sim)]].map(([k, v], i) => (
          <div key={k} className={`border-white/10 px-4 py-4 ${i === 0 ? 'col-span-2 border-b bg-amber-brand text-on-accent sm:col-span-1 sm:border-b-0' : 'border-b border-r'}`}>
            <p className="font-display text-3xl font-bold leading-none">{v}</p>
            <p className={`mt-1.5 text-[10px] font-extrabold uppercase tracking-[0.15em] ${i === 0 ? 'text-on-accent/70' : 'text-navy-300'}`}>{k}</p>
          </div>
        ))}
      </div>

      {entries.length === 0 ? (
        <Empty>No flights logged yet. Tap "Log a flight" after your next session.</Empty>
      ) : (
        <>
          <div className="space-y-2 sm:hidden">
            {entries.map((e) => (
              <button key={e.id} onClick={() => setEditing(e)} className="w-full rounded-xl bg-white p-4 text-left shadow-sm ring-1 ring-slate-200">
                <div className="flex justify-between"><span className="font-semibold text-navy-900">{e.session_type === 'Simulator' ? `Simulator: ${e.aircraft}` : e.aircraft}</span><span className="font-bold">{hours(e.minutes)}</span></div>
                <p className="text-sm text-slate-600">{fmtDate(e.flight_date)} · {e.role}{e.session_type === 'Simulator' ? '' : ` · ${e.operation} · ${e.day_night}`}{e.flights > 1 ? ` · ${e.flights} flights` : ''}</p>
                <p className="truncate text-xs text-slate-500">{e.instructor_signed && '✔ Signed · '}{[route(e), e.remarks].filter(Boolean).join(' · ')}</p>
              </button>
            ))}
          </div>
          <Card className="hidden overflow-x-auto !p-0 sm:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>{['Date', 'Type', 'RPA', 'Reg', 'From / to', 'Role', 'Ops', 'Flights', 'Time', 'Remarks'].map((h) => <th key={h} className="px-3 py-2">{h}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {entries.map((e) => (
                  <tr key={e.id} className="cursor-pointer hover:bg-navy-50" onClick={() => setEditing(e)}>
                    <td className="whitespace-nowrap px-3 py-2">{fmtDate(e.flight_date)}</td>
                    <td className="px-3 py-2">{e.session_type === 'Simulator' ? <Badge>Sim</Badge> : e.rpa_class}</td>
                    <td className="px-3 py-2 font-medium">{e.aircraft}</td>
                    <td className="px-3 py-2">{e.registration}</td>
                    <td className="px-3 py-2">{route(e)}</td>
                    <td className="px-3 py-2">{e.role}</td>
                    <td className="whitespace-nowrap px-3 py-2">{e.session_type === 'Simulator' ? '' : `${e.operation} · ${e.day_night}`}</td>
                    <td className="px-3 py-2">{e.flights}</td>
                    <td className="px-3 py-2 font-semibold">{hours(e.minutes)}</td>
                    <td className="max-w-xs truncate px-3 py-2 text-slate-600">{e.instructor_signed && <Badge tone="green">Signed</Badge>} {e.remarks}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </>
      )}
      <p className="mt-4 text-xs text-slate-500">
        SACAA Part 101: record all flight, instruction and simulator time; print an electronic logbook at least every 90 days and file it in a binder;
        keep logbooks for at least 60 months after your licence lapses; produce them to an authorised officer on request. Signed entries are locked and cannot be changed.
      </p>
    </>
  )
}

const route = (e: Entry) =>
  e.takeoff_place && e.landing_place && e.takeoff_place !== e.landing_place ? `${e.takeoff_place} → ${e.landing_place}` : (e.takeoff_place || e.location || '')

function EntryForm({ entry, aircraft, onDone, onDelete }: { entry: Entry; aircraft: string[]; onDone: (e: Entry | null) => void; onDelete: (e: Entry) => void }) {
  const [e, setE] = useState(entry)
  const [h, setH] = useState(Math.floor(entry.minutes / 60))
  const [m, setM] = useState(entry.minutes % 60)
  const [err, setErr] = useState('')
  const isNew = !entry.aircraft
  const locked = entry.instructor_signed && !!entry.signed_at
  const sim = e.session_type === 'Simulator'
  const set = <K extends keyof Entry>(k: K, v: Entry[K]) => setE({ ...e, [k]: v })
  const opt = (v: string) => v.trim() || null

  function submit(ev: FormEvent) {
    ev.preventDefault()
    const minutes = h * 60 + m
    if (minutes <= 0) return setErr('Add the flight time.')
    if (e.instructor_signed && (!e.instructor_name || !e.instructor_licence)) return setErr('A signed entry needs the instructor\'s name and licence number.')
    if (e.instructor_signed && !window.confirm('Once signed, this entry is locked and cannot be changed or deleted. Continue?')) return
    onDone({ ...e, minutes, location: e.takeoff_place ?? e.location })
  }

  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle title={locked ? 'Signed entry' : isNew ? 'Log a flight' : 'Edit flight'} />
      {locked && <div className="mb-4"><Alert kind="success">Signed by {entry.instructor_name} ({entry.instructor_licence}) on {fmtDate(entry.signed_at)}. Signed entries are locked.</Alert></div>}
      <Card>
        <form onSubmit={submit} className="space-y-4">
          <fieldset disabled={locked} className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
              {(['Flight', 'Simulator'] as const).map((v) => (
                <button type="button" key={v} onClick={() => set('session_type', v)} className={`rounded-xl p-2.5 text-sm font-semibold ring-1 ${e.session_type === v ? 'bg-navy-900 text-white ring-navy-900' : 'ring-slate-300'}`}>{v === 'Flight' ? 'Flight' : 'Simulator session'}</button>
              ))}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Date"><Input type="date" required value={e.flight_date} onChange={(x) => set('flight_date', x.target.value)} /></Field>
              <Field label={sim ? 'Simulator / software' : 'RPA make and model'} hint={sim ? 'e.g. DJI Flight Simulator' : 'e.g. DJI Mavic 3 Enterprise'}>
                <Input required list="aircraft-list" value={e.aircraft} onChange={(x) => set('aircraft', x.target.value)} />
                <datalist id="aircraft-list">{aircraft.map((a) => <option key={a} value={a} />)}</datalist>
              </Field>
              {!sim && <>
                <Field label="RPA class"><Select value={e.rpa_class ?? 'Multirotor'} onChange={(x) => set('rpa_class', x.target.value)}>{['Multirotor', 'Fixed-wing', 'VTOL hybrid', 'Helicopter', 'Other'].map((r) => <option key={r}>{r}</option>)}</Select></Field>
                <Field label="Registration (ZS-…)"><Input value={e.registration ?? ''} onChange={(x) => set('registration', opt(x.target.value))} /></Field>
                <Field label="Take-off place"><Input required value={e.takeoff_place ?? ''} onChange={(x) => set('takeoff_place', opt(x.target.value))} /></Field>
                <Field label="Landing place" hint="Leave blank if the same."><Input value={e.landing_place ?? ''} onChange={(x) => set('landing_place', opt(x.target.value))} /></Field>
                <Field label="Take-off time (optional)"><Input type="time" value={e.takeoff_time?.slice(0, 5) ?? ''} onChange={(x) => set('takeoff_time', x.target.value || null)} /></Field>
                <Field label="Landing time (optional)"><Input type="time" value={e.landing_time?.slice(0, 5) ?? ''} onChange={(x) => set('landing_time', x.target.value || null)} /></Field>
              </>}
              <Field label="Your role"><Select value={e.role} onChange={(x) => set('role', x.target.value)}>
                <option value="PIC">Pilot in command (PIC)</option><option value="Student">Student (dual instruction)</option><option value="Instructor">Instructor</option><option value="Observer">Observer</option>
              </Select></Field>
              <Field label="Purpose"><Input placeholder="Training, survey, inspection, film…" value={e.purpose ?? ''} onChange={(x) => set('purpose', opt(x.target.value))} /></Field>
              {!sim && <>
                <Field label="Operation"><Select value={e.operation} onChange={(x) => set('operation', x.target.value)}>{['VLOS', 'EVLOS', 'BVLOS'].map((r) => <option key={r}>{r}</option>)}</Select></Field>
                <Field label="Day or night"><Select value={e.day_night} onChange={(x) => set('day_night', x.target.value)}>{['Day', 'Night'].map((r) => <option key={r}>{r}</option>)}</Select></Field>
                <Field label="Number of flights"><Input type="number" min={1} required value={e.flights} onChange={(x) => set('flights', Math.max(1, Number(x.target.value)))} /></Field>
              </>}
              <Field label={sim ? 'Simulator time' : 'Total flight time'}>
                <div className="flex items-center gap-2">
                  <Input type="number" min={0} value={h} onChange={(x) => setH(Math.max(0, Number(x.target.value)))} aria-label="Hours" /> h
                  <Input type="number" min={0} max={59} value={m} onChange={(x) => setM(Math.min(59, Math.max(0, Number(x.target.value))))} aria-label="Minutes" /> min
                </div>
              </Field>
            </div>
            <Field label="Remarks"><Textarea rows={3} value={e.remarks ?? ''} onChange={(x) => set('remarks', opt(x.target.value))} /></Field>
            {(e.role === 'Student' || sim || e.instructor_name) && (
              <div className="space-y-3 rounded-xl bg-slate-50 p-4">
                <p className="text-sm font-semibold text-navy-900">Instructor certification</p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Instructor name"><Input value={e.instructor_name ?? ''} onChange={(x) => set('instructor_name', opt(x.target.value))} /></Field>
                  <Field label="Instructor licence / RPC no."><Input value={e.instructor_licence ?? ''} onChange={(x) => set('instructor_licence', opt(x.target.value))} /></Field>
                </div>
                <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-0.5" checked={e.instructor_signed} onChange={(x) => set('instructor_signed', x.target.checked)} />
                  <span>The instructor has checked and certifies this entry. The entry is then locked. The printed page carries the instructor's handwritten signature.</span></label>
              </div>
            )}
          </fieldset>
          {err && <Alert kind="error">{err}</Alert>}
          <div className="flex flex-wrap justify-between gap-2">
            <div className="flex gap-2">
              {!locked && <Button type="submit">Save</Button>}
              <Button type="button" variant="secondary" onClick={() => onDone(null)}>{locked ? 'Back' : 'Cancel'}</Button>
              {!isNew && !locked && <Button type="button" variant="ghost" onClick={() => setE({ ...e, instructor_name: e.instructor_name ?? '' })}>Add instructor</Button>}
            </div>
            {!isNew && !locked && <Button type="button" variant="danger" onClick={() => window.confirm('Delete this flight from your logbook?') && onDelete(e)}>Delete</Button>}
          </div>
        </form>
      </Card>
    </div>
  )
}
