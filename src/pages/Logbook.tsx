import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useAuth } from '../lib/auth'
import { cachedEntries, deleteEntry, newEntry, pendingCount, saveEntry, sync, toCsv, type Entry } from '../lib/offlineLogbook'
import { fmtDate, hours } from '../lib/format'
import { Alert, Badge, Button, Card, Empty, Field, Input, PageTitle, Select, Textarea } from '../components/ui'

export default function Logbook() {
  const { profile } = useAuth()
  const uid = profile!.id
  const [entries, setEntries] = useState<Entry[]>(() => cachedEntries(uid))
  const [pending, setPending] = useState(() => pendingCount(uid))
  const [editing, setEditing] = useState<Entry | null>(null)
  const [status, setStatus] = useState('')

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
    const on = () => doSync()
    window.addEventListener('online', on)
    return () => window.removeEventListener('online', on)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid])

  const totals = useMemo(() => {
    const t = { minutes: 0, flights: 0, bvlos: 0, night: 0, pic: 0, byAircraft: new Map<string, number>() }
    for (const e of entries) {
      t.minutes += e.minutes; t.flights += e.flights
      if (e.operation === 'BVLOS') t.bvlos += e.minutes
      if (e.day_night === 'Night') t.night += e.minutes
      if (e.role === 'PIC') t.pic += e.minutes
      t.byAircraft.set(e.aircraft, (t.byAircraft.get(e.aircraft) ?? 0) + e.minutes)
    }
    return t
  }, [entries])

  function exportCsv() {
    const blob = new Blob([toCsv(entries)], { type: 'text/csv' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `pilot-file-logbook-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
  }

  if (editing) return <EntryForm entry={editing} aircraft={[...totals.byAircraft.keys()]} onDone={(e) => {
    if (e) saveEntry(uid, e)
    setEditing(null); refresh(); if (e) doSync()
  }} onDelete={(e) => { deleteEntry(uid, e); setEditing(null); refresh(); doSync() }} />

  return (
    <>
      <PageTitle title="My logbook" sub="Free, private and works offline. Log each flying session after you land."
        action={<div className="flex gap-2"><Button variant="secondary" onClick={() => window.print()}>Print / PDF</Button><Button variant="secondary" onClick={exportCsv} disabled={!entries.length}>Export CSV</Button><Button onClick={() => setEditing(newEntry(uid))}>+ Log a flight</Button></div>} />
      {status && <div className="mb-4"><Alert kind="warn">{status}</Alert></div>}
      {pending > 0 && <p className="mb-4 text-sm text-amber-700">{pending} change{pending > 1 ? 's' : ''} waiting to upload.</p>}

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {[['Total', hours(totals.minutes)], ['Flights', String(totals.flights)], ['PIC', hours(totals.pic)], ['BVLOS', hours(totals.bvlos)], ['Night', hours(totals.night)]].map(([k, v]) => (
          <Card key={k} className="!p-4 text-center"><p className="text-2xl font-extrabold text-navy-900">{v}</p><p className="text-xs text-slate-500">{k} {k !== 'Flights' && '(h:mm)'}</p></Card>
        ))}
      </div>

      {entries.length === 0 ? (
        <Empty>No flights logged yet. Tap "Log a flight" after your next session.</Empty>
      ) : (
        <>
        <div className="space-y-2 sm:hidden">
          {entries.map((e) => (
            <button key={e.id} onClick={() => setEditing(e)} className="w-full rounded-xl bg-white p-4 text-left shadow-sm ring-1 ring-slate-200">
              <div className="flex justify-between"><span className="font-semibold text-navy-900">{e.aircraft}</span><span className="font-bold">{hours(e.minutes)}</span></div>
              <p className="text-sm text-slate-600">{fmtDate(e.flight_date)} · {e.role} · {e.operation} · {e.day_night}{e.flights > 1 ? ` · ${e.flights} flights` : ''}</p>
              {(e.location || e.remarks) && <p className="truncate text-xs text-slate-500">{[e.location, e.remarks].filter(Boolean).join(' · ')}</p>}
            </button>
          ))}
        </div>
        <Card className="hidden overflow-x-auto !p-0 sm:block">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>{['Date', 'Aircraft', 'Reg', 'Role', 'Location', 'Ops', 'Flights', 'Time', 'Remarks'].map((h) => <th key={h} className="px-3 py-2">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {entries.map((e) => (
                <tr key={e.id} className="cursor-pointer hover:bg-navy-50" onClick={() => setEditing(e)}>
                  <td className="whitespace-nowrap px-3 py-2">{fmtDate(e.flight_date)}</td>
                  <td className="px-3 py-2 font-medium">{e.aircraft}</td>
                  <td className="px-3 py-2">{e.registration}</td>
                  <td className="px-3 py-2">{e.role}</td>
                  <td className="px-3 py-2">{e.location}</td>
                  <td className="whitespace-nowrap px-3 py-2">{e.operation} · {e.day_night}</td>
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
      <p className="mt-4 text-xs text-slate-500">Keep your logbook in line with SACAA Part 101 requirements. Pilot File is a record-keeping tool; check with your ATO or operator what your official logbook must contain.</p>
    </>
  )
}

function EntryForm({ entry, aircraft, onDone, onDelete }: { entry: Entry; aircraft: string[]; onDone: (e: Entry | null) => void; onDelete: (e: Entry) => void }) {
  const [e, setE] = useState(entry)
  const [h, setH] = useState(Math.floor(entry.minutes / 60))
  const [m, setM] = useState(entry.minutes % 60)
  const [err, setErr] = useState('')
  const isNew = !entry.aircraft
  const set = <K extends keyof Entry>(k: K, v: Entry[K]) => setE({ ...e, [k]: v })

  function submit(ev: FormEvent) {
    ev.preventDefault()
    const minutes = h * 60 + m
    if (minutes <= 0) return setErr('Add the flight time.')
    onDone({ ...e, minutes, registration: e.registration || null, location: e.location || null, remarks: e.remarks || null, purpose: e.purpose || null, instructor_name: e.instructor_name || null })
  }

  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle title={isNew ? 'Log a flight' : 'Edit flight'} />
      <Card>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Date"><Input type="date" required value={e.flight_date} onChange={(x) => set('flight_date', x.target.value)} /></Field>
            <Field label="Aircraft" hint="e.g. DJI Mavic 3 Enterprise">
              <Input required list="aircraft-list" value={e.aircraft} onChange={(x) => set('aircraft', x.target.value)} />
              <datalist id="aircraft-list">{aircraft.map((a) => <option key={a} value={a} />)}</datalist>
            </Field>
            <Field label="Registration (optional)"><Input value={e.registration ?? ''} onChange={(x) => set('registration', x.target.value)} /></Field>
            <Field label="Location"><Input value={e.location ?? ''} onChange={(x) => set('location', x.target.value)} /></Field>
            <Field label="Your role"><Select value={e.role} onChange={(x) => set('role', x.target.value)}>{['PIC', 'Student', 'Instructor', 'Observer'].map((r) => <option key={r}>{r}</option>)}</Select></Field>
            <Field label="Purpose (optional)"><Input placeholder="Training, survey, inspection, film…" value={e.purpose ?? ''} onChange={(x) => set('purpose', x.target.value)} /></Field>
            <Field label="Operation"><Select value={e.operation} onChange={(x) => set('operation', x.target.value)}>{['VLOS', 'EVLOS', 'BVLOS'].map((r) => <option key={r}>{r}</option>)}</Select></Field>
            <Field label="Day or night"><Select value={e.day_night} onChange={(x) => set('day_night', x.target.value)}>{['Day', 'Night'].map((r) => <option key={r}>{r}</option>)}</Select></Field>
            <Field label="Number of flights"><Input type="number" min={1} required value={e.flights} onChange={(x) => set('flights', Math.max(1, Number(x.target.value)))} /></Field>
            <Field label="Total flight time">
              <div className="flex items-center gap-2">
                <Input type="number" min={0} value={h} onChange={(x) => setH(Math.max(0, Number(x.target.value)))} aria-label="Hours" /> h
                <Input type="number" min={0} max={59} value={m} onChange={(x) => setM(Math.min(59, Math.max(0, Number(x.target.value))))} aria-label="Minutes" /> min
              </div>
            </Field>
          </div>
          <Field label="Remarks"><Textarea rows={3} value={e.remarks ?? ''} onChange={(x) => set('remarks', x.target.value)} /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Instructor (training flights)"><Input value={e.instructor_name ?? ''} onChange={(x) => set('instructor_name', x.target.value)} /></Field>
            <label className="flex items-center gap-2 self-end pb-3 text-sm"><input type="checkbox" checked={e.instructor_signed} onChange={(x) => set('instructor_signed', x.target.checked)} /> Instructor has signed off this entry</label>
          </div>
          {err && <Alert kind="error">{err}</Alert>}
          <div className="flex flex-wrap justify-between gap-2">
            <div className="flex gap-2"><Button type="submit">Save</Button><Button type="button" variant="secondary" onClick={() => onDone(null)}>Cancel</Button></div>
            {!isNew && <Button type="button" variant="danger" onClick={() => confirmDelete(e, onDelete)}>Delete</Button>}
          </div>
        </form>
      </Card>
    </div>
  )
}

function confirmDelete(e: Entry, onDelete: (e: Entry) => void) {
  if (window.confirm('Delete this flight from your logbook?')) onDelete(e)
}
