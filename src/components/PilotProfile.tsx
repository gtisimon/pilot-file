import { useEffect, useState, type FormEvent } from 'react'
import { supabase, type Tables } from '../lib/supabase'
import { openUrl } from '../lib/native'
import { fmtDate, today } from '../lib/format'
import { Alert, Badge, Button, Card, Empty, Field, Input, Select, Textarea } from './ui'

type Qual = Tables<'qualifications'>
type Exp = Tables<'experience'>
const KINDS = ['Licence (RPL/RPC)', 'Rating', 'Medical', 'Course certificate', 'Radio licence', 'Other']

export async function openDocument(path: string) {
  const { data, error } = await supabase.storage.from('documents').createSignedUrl(path, 120)
  if (data) openUrl(data.signedUrl)
  else window.alert(error?.message ?? 'Could not open the document.')
}

function expiry(q: Qual) {
  if (!q.expires_on) return null
  const days = Math.floor((new Date(q.expires_on).getTime() - Date.now()) / 86400000)
  if (days < 0) return <Badge tone="red">Expired {fmtDate(q.expires_on)}</Badge>
  if (days <= 60) return <Badge tone="amber">Expires {fmtDate(q.expires_on)}</Badge>
  return <span className="text-xs text-slate-500">Valid to {fmtDate(q.expires_on)}</span>
}

function QualRow({ q, actions }: { q: Qual; actions?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-2 rounded-xl p-3 ring-1 ring-slate-200">
      <div>
        <p className="font-semibold text-navy-900">{q.title} {q.verified && <Badge tone="green">Verified</Badge>}</p>
        <p className="text-sm text-slate-600">{[q.kind, q.issuer, q.number && `No. ${q.number}`, q.issued_on && `Issued ${fmtDate(q.issued_on)}`].filter(Boolean).join(' · ')}</p>
        <div className="mt-1">{expiry(q)}</div>
      </div>
      <div className="flex gap-2">
        {q.file_path && <Button variant="secondary" className="!py-1.5 text-xs" onClick={() => openDocument(q.file_path!)}>View document</Button>}
        {actions}
      </div>
    </div>
  )
}

export function QualificationsEditor({ uid }: { uid: string }) {
  const [rows, setRows] = useState<Qual[] | null>(null)
  const blank = { kind: 'Licence (RPL/RPC)', title: '', issuer: '', number: '', issued_on: '', expires_on: '' }
  const [f, setF] = useState<typeof blank | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const load = () => supabase.from('qualifications').select('*').eq('user_id', uid).order('created_at', { ascending: false }).then(({ data }) => setRows(data ?? []))
  useEffect(() => { load() }, [uid]) // eslint-disable-line react-hooks/exhaustive-deps

  async function save(e: FormEvent) {
    e.preventDefault(); setErr('')
    if (file && file.size > 10 * 1024 * 1024) return setErr('Files must be 10 MB or smaller.')
    setBusy(true)
    let file_path: string | null = null
    if (file) {
      file_path = `${uid}/${crypto.randomUUID()}-${file.name.replace(/[^\w.-]+/g, '_')}`
      const { error } = await supabase.storage.from('documents').upload(file_path, file)
      if (error) { setBusy(false); return setErr(error.message) }
    }
    const { error } = await supabase.from('qualifications').insert({
      kind: f!.kind, title: f!.title, issuer: f!.issuer || null, number: f!.number || null,
      issued_on: f!.issued_on || null, expires_on: f!.expires_on || null, file_path,
    })
    setBusy(false)
    if (error) return setErr(error.message)
    setF(null); setFile(null); load()
  }
  async function remove(q: Qual) {
    if (!window.confirm(`Remove ${q.title}?`)) return
    if (q.file_path) await supabase.storage.from('documents').remove([q.file_path])
    await supabase.from('qualifications').delete().eq('id', q.id)
    load()
  }

  return (
    <Card className="space-y-3">
      <div className="flex items-center justify-between"><h2 className="font-bold text-navy-900">Qualifications and documents</h2>{!f && <Button onClick={() => setF(blank)}>+ Add</Button>}</div>
      <p className="text-sm text-slate-600">Add your licence, ratings, medical and course certificates. Employers you apply to, or who can see your profile, can view them. We may check and mark them Verified.</p>
      {f && (
        <form onSubmit={save} className="space-y-3 rounded-xl bg-slate-50 p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Type"><Select value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}>{KINDS.map((k) => <option key={k}>{k}</option>)}</Select></Field>
            <Field label="Title"><Input required placeholder="e.g. Remote Pilot Licence, Multirotor" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
            <Field label="Issued by"><Input placeholder="e.g. SACAA, Focus Air" value={f.issuer} onChange={(e) => setF({ ...f, issuer: e.target.value })} /></Field>
            <Field label="Number"><Input value={f.number} onChange={(e) => setF({ ...f, number: e.target.value })} /></Field>
            <Field label="Issue date"><Input type="date" max={today()} value={f.issued_on} onChange={(e) => setF({ ...f, issued_on: e.target.value })} /></Field>
            <Field label="Expiry date"><Input type="date" value={f.expires_on} onChange={(e) => setF({ ...f, expires_on: e.target.value })} /></Field>
          </div>
          <Field label="Upload a copy (PDF or photo, max 10 MB)"><Input type="file" accept="application/pdf,image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></Field>
          <p className="text-xs text-slate-500">Upload only your own genuine documents. Cover any ID number on the copy.</p>
          {err && <Alert kind="error">{err}</Alert>}
          <div className="flex gap-2"><Button type="submit" busy={busy}>Save</Button><Button type="button" variant="secondary" onClick={() => setF(null)}>Cancel</Button></div>
        </form>
      )}
      {rows && rows.length === 0 && !f && <Empty>No qualifications added yet.</Empty>}
      {rows?.map((q) => <QualRow key={q.id} q={q} actions={<Button variant="ghost" className="!py-1.5 text-xs text-red-600" onClick={() => remove(q)}>Remove</Button>} />)}
    </Card>
  )
}

export function ExperienceEditor({ uid }: { uid: string }) {
  const [rows, setRows] = useState<Exp[] | null>(null)
  const blank = { title: '', organisation: '', location: '', start_date: '', end_date: '', description: '' }
  const [f, setF] = useState<(typeof blank & { id?: string }) | null>(null)
  const [err, setErr] = useState('')
  const load = () => supabase.from('experience').select('*').eq('user_id', uid).order('start_date', { ascending: false, nullsFirst: true }).then(({ data }) => setRows(data ?? []))
  useEffect(() => { load() }, [uid]) // eslint-disable-line react-hooks/exhaustive-deps

  async function save(e: FormEvent) {
    e.preventDefault(); setErr('')
    const { id, ...r } = f!
    const row = { ...r, organisation: r.organisation || null, location: r.location || null, start_date: r.start_date || null, end_date: r.end_date || null, description: r.description || null }
    const { error } = id ? await supabase.from('experience').update(row).eq('id', id) : await supabase.from('experience').insert(row)
    if (error) return setErr(error.message)
    setF(null); load()
  }

  return (
    <Card className="space-y-3">
      <div className="flex items-center justify-between"><h2 className="font-bold text-navy-900">Work experience</h2>{!f && <Button onClick={() => setF(blank)}>+ Add</Button>}</div>
      {f && (
        <form onSubmit={save} className="space-y-3 rounded-xl bg-slate-50 p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Role"><Input required placeholder="e.g. Survey pilot" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
            <Field label="Company / organisation"><Input value={f.organisation} onChange={(e) => setF({ ...f, organisation: e.target.value })} /></Field>
            <Field label="Location"><Input value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} /></Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label="From"><Input type="month" value={f.start_date.slice(0, 7)} onChange={(e) => setF({ ...f, start_date: e.target.value ? e.target.value + '-01' : '' })} /></Field>
              <Field label="To" hint="Blank = current"><Input type="month" value={f.end_date.slice(0, 7)} onChange={(e) => setF({ ...f, end_date: e.target.value ? e.target.value + '-01' : '' })} /></Field>
            </div>
          </div>
          <Field label="What you did"><Textarea value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} placeholder="Aircraft flown, type of work, projects, results…" /></Field>
          {err && <Alert kind="error">{err}</Alert>}
          <div className="flex gap-2"><Button type="submit">Save</Button><Button type="button" variant="secondary" onClick={() => setF(null)}>Cancel</Button></div>
        </form>
      )}
      {rows && rows.length === 0 && !f && <Empty>No experience added yet.</Empty>}
      {rows?.map((x) => (
        <div key={x.id} className="flex items-start justify-between gap-2 rounded-xl p-3 ring-1 ring-slate-200">
          <ExpView x={x} />
          <div className="flex gap-1">
            <Button variant="ghost" className="!py-1.5 text-xs" onClick={() => setF({ id: x.id, title: x.title, organisation: x.organisation ?? '', location: x.location ?? '', start_date: x.start_date ?? '', end_date: x.end_date ?? '', description: x.description ?? '' })}>Edit</Button>
            <Button variant="ghost" className="!py-1.5 text-xs text-red-600" onClick={async () => { if (window.confirm('Remove this?')) { await supabase.from('experience').delete().eq('id', x.id); load() } }}>Remove</Button>
          </div>
        </div>
      ))}
    </Card>
  )
}

const month = (d: string | null) => (d ? new Date(d).toLocaleDateString('en-ZA', { month: 'short', year: 'numeric' }) : '')
function ExpView({ x }: { x: Exp }) {
  return (
    <div>
      <p className="font-semibold text-navy-900">{x.title}{x.organisation && <span className="font-normal text-slate-600"> · {x.organisation}</span>}</p>
      <p className="text-xs text-slate-500">{[x.location, x.start_date && `${month(x.start_date)} to ${x.end_date ? month(x.end_date) : 'now'}`].filter(Boolean).join(' · ')}</p>
      {x.description && <p className="mt-1 whitespace-pre-line text-sm text-slate-700">{x.description}</p>}
    </div>
  )
}

/** Read-only view of a pilot's qualifications and experience, for employers and admins. */
export function PilotDetails({ pilotId }: { pilotId: string }) {
  const [quals, setQuals] = useState<Qual[] | null>(null)
  const [exp, setExp] = useState<Exp[]>([])
  useEffect(() => {
    supabase.from('qualifications').select('*').eq('user_id', pilotId).order('created_at', { ascending: false }).then(({ data }) => setQuals(data ?? []))
    supabase.from('experience').select('*').eq('user_id', pilotId).order('start_date', { ascending: false }).then(({ data }) => setExp(data ?? []))
  }, [pilotId])
  if (!quals) return null
  return (
    <div className="mt-3 space-y-3 border-t pt-3">
      <div><p className="mb-2 text-sm font-semibold">Qualifications</p>{quals.length ? <div className="space-y-2">{quals.map((q) => <QualRow key={q.id} q={q} />)}</div> : <p className="text-sm text-slate-500">None added.</p>}</div>
      <div><p className="mb-2 text-sm font-semibold">Experience</p>{exp.length ? <div className="space-y-3">{exp.map((x) => <ExpView key={x.id} x={x} />)}</div> : <p className="text-sm text-slate-500">None added.</p>}</div>
    </div>
  )
}

export { QualRow }
