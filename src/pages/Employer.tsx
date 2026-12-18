import { Avatar } from '../components/Avatar'
import { useEffect, useState, type FormEvent } from 'react'
import { useAuth } from '../lib/auth'
import { supabase, type Tables } from '../lib/supabase'
import { fmtDate, hours } from '../lib/format'
import { Alert, Badge, Button, ButtonLink, Card, Empty, Field, Input, Loading, PageHero, Select, Textarea, cx, statusTone } from '../components/ui'
import { PilotDetails } from '../components/PilotProfile'

type Employer = Tables<'employers'>
type Job = Tables<'jobs'>
type Pilot = Tables<'profiles'>
type App = Tables<'applications'> & { pilot: Pilot | null }

export default function EmployerPage() {
  const { profile } = useAuth()
  const [emp, setEmp] = useState<Employer | null | undefined>()
  const [tab, setTab] = useState<'jobs' | 'pilots' | 'company'>('jobs')

  const load = () => supabase.from('employers').select('*').eq('owner_id', profile!.id).maybeSingle().then(({ data }) => setEmp(data))
  useEffect(() => { load() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  if (emp === undefined) return <Loading />
  if (!emp) return <CompanyForm onSaved={load} />

  return (
    <>
      <PageHero title={emp.company_name} sub={emp.approved ? 'Approved employer' : undefined} action={<ButtonLink to="/hire" variant="light">Request staff or a job done</ButtonLink>} />
      {!emp.approved && <div className="mb-6"><Alert kind="warn">Thanks for registering. We check every employer before they can post jobs or see pilot profiles. You'll get an email once you're approved, usually within one working day.</Alert></div>}
      <div className="mb-6 flex gap-2">
        {(['jobs', 'pilots', 'company'] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={cx('rounded-lg px-4 py-2 text-sm font-semibold', tab === t ? 'bg-navy-900 text-white' : 'bg-white ring-1 ring-slate-300')}>
            {{ jobs: 'Jobs and applicants', pilots: 'Find pilots', company: 'Company details' }[t]}
          </button>
        ))}
      </div>
      {tab === 'jobs' && <JobsTab emp={emp} />}
      {tab === 'pilots' && (emp.approved ? <PilotSearch /> : <Empty>Pilot search opens once your company is approved.</Empty>)}
      {tab === 'company' && <CompanyForm existing={emp} onSaved={load} />}
    </>
  )
}

function CompanyForm({ existing, onSaved }: { existing?: Employer; onSaved: () => void }) {
  const [f, setF] = useState({ company_name: existing?.company_name ?? '', website: existing?.website ?? '', region: existing?.region ?? '', description: existing?.description ?? '', contact_phone: existing?.contact_phone ?? '' })
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true); setErr('')
    const { error } = existing ? await supabase.from('employers').update(f).eq('id', existing.id) : await supabase.from('employers').insert(f)
    setBusy(false)
    if (error) setErr(error.message)
    else onSaved()
  }
  return (
    <div className="mx-auto max-w-2xl">
      {!existing && <PageHero title="Register your company" sub="Post drone jobs and find pilots for free. We approve each company before it goes live." />}
      <Card>
        <form onSubmit={submit} className="space-y-4">
          <Field label="Company name"><Input required value={f.company_name} onChange={(e) => setF({ ...f, company_name: e.target.value })} /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Website"><Input type="url" placeholder="https://" value={f.website} onChange={(e) => setF({ ...f, website: e.target.value })} /></Field>
            <Field label="Phone"><Input value={f.contact_phone} onChange={(e) => setF({ ...f, contact_phone: e.target.value })} /></Field>
          </div>
          <Field label="Where you operate"><Input value={f.region} onChange={(e) => setF({ ...f, region: e.target.value })} /></Field>
          <Field label="About the company"><Textarea value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
          {err && <Alert kind="error">{err}</Alert>}
          <Button type="submit" busy={busy}>{existing ? 'Save' : 'Register company'}</Button>
        </form>
      </Card>
    </div>
  )
}

const emptyJob = { title: '', description: '', location: '', job_type: 'Contract', requirements: '', pay: '', closes_on: '' }

function JobsTab({ emp }: { emp: Employer }) {
  const [jobs, setJobs] = useState<Job[]>([])
  const [form, setForm] = useState<typeof emptyJob & { id?: string } | null>(null)
  const [open, setOpen] = useState<string | null>(null)
  const [err, setErr] = useState('')
  const load = () => supabase.from('jobs').select('*').eq('employer_id', emp.id).order('created_at', { ascending: false }).then(({ data }) => setJobs(data ?? []))
  useEffect(() => { load() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  async function save(e: FormEvent) {
    e.preventDefault()
    setErr('')
    const row = { ...form!, closes_on: form!.closes_on || null, employer_id: emp.id }
    const { id, ...rest } = row
    const { error } = id ? await supabase.from('jobs').update(rest).eq('id', id) : await supabase.from('jobs').insert(rest)
    if (error) return setErr(error.message)
    setForm(null); load()
  }
  async function toggle(j: Job) {
    await supabase.from('jobs').update({ status: j.status === 'open' ? 'closed' : 'open' }).eq('id', j.id)
    load()
  }

  if (form) return (
    <Card className="mx-auto max-w-2xl">
      <form onSubmit={save} className="space-y-4">
        <Field label="Job title"><Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Survey drone pilot, Richards Bay" /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Location"><Input required value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></Field>
          <Field label="Type"><Select value={form.job_type} onChange={(e) => setForm({ ...form, job_type: e.target.value })}>{['Full-time', 'Part-time', 'Contract', 'Once-off'].map((t) => <option key={t}>{t}</option>)}</Select></Field>
          <Field label="Pay (optional)"><Input value={form.pay ?? ''} onChange={(e) => setForm({ ...form, pay: e.target.value })} placeholder="e.g. R2,500 a day" /></Field>
          <Field label="Closing date (optional)"><Input type="date" value={form.closes_on ?? ''} onChange={(e) => setForm({ ...form, closes_on: e.target.value })} /></Field>
        </div>
        <Field label="Description"><Textarea required rows={6} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
        <Field label="Requirements"><Textarea value={form.requirements ?? ''} onChange={(e) => setForm({ ...form, requirements: e.target.value })} placeholder="RPC, ratings, hours, equipment…" /></Field>
        {err && <Alert kind="error">{err}</Alert>}
        <div className="flex gap-2"><Button type="submit">Save job</Button><Button type="button" variant="secondary" onClick={() => setForm(null)}>Cancel</Button></div>
      </form>
    </Card>
  )

  return (
    <div className="space-y-3">
      <Button disabled={!emp.approved} onClick={() => setForm({ ...emptyJob })}>+ Post a job</Button>
      {jobs.length === 0 ? <Empty>No jobs posted yet.</Empty> : jobs.map((j) => (
        <Card key={j.id}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div><p className="font-bold text-navy-900">{j.title}</p><p className="text-sm text-slate-600">{j.location} · {j.job_type} · posted {fmtDate(j.created_at)}</p></div>
            <div className="flex items-center gap-2">
              <Badge tone={statusTone(j.status)}>{j.status}</Badge>
              <Button variant="ghost" onClick={() => setForm({ id: j.id, title: j.title, description: j.description, location: j.location, job_type: j.job_type, requirements: j.requirements ?? '', pay: j.pay ?? '', closes_on: j.closes_on ?? '' })}>Edit</Button>
              <Button variant="ghost" onClick={() => toggle(j)}>{j.status === 'open' ? 'Close' : 'Reopen'}</Button>
              <Button variant="secondary" onClick={() => setOpen(open === j.id ? null : j.id)}>Applicants</Button>
            </div>
          </div>
          {open === j.id && <Applicants jobId={j.id} />}
        </Card>
      ))}
    </div>
  )
}

function PilotCard({ p, extra }: { p: Pilot; extra?: React.ReactNode }) {
  const [h, setH] = useState<{ total_minutes: number; total_flights: number; bvlos_minutes: number } | null>(null)
  const [more, setMore] = useState(false)
  useEffect(() => { supabase.rpc('pilot_hours', { p_user: p.id }).then(({ data }) => setH(data?.[0] ?? null)) }, [p.id])
  return (
    <div className="rounded-xl p-4 ring-1 ring-slate-200">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-start gap-3">
          <Avatar path={p.avatar_path} name={p.full_name} size="md" className="!ring-slate-100" />
          <div>
          <p className="font-semibold text-navy-900">{p.full_name}</p>
          {p.headline && <p className="text-sm text-navy-700">{p.headline}</p>}
          <p className="text-sm text-slate-600">{[p.region, p.rpc_number && `RPC ${p.rpc_number}`, p.experience_years != null && `${p.experience_years} yrs flying`].filter(Boolean).join(' · ')}</p>
          </div>
        </div>
        {h && <p className="text-right text-sm"><b>{hours(Number(h.total_minutes))}</b> h logged · {String(h.total_flights)} flights<br /><span className="text-slate-500">{hours(Number(h.bvlos_minutes))} h BVLOS</span></p>}
      </div>
      {p.ratings.length > 0 && <div className="mt-2 flex flex-wrap gap-1">{p.ratings.map((r) => <Badge key={r} tone="blue">{r}</Badge>)}</div>}
      {p.bio && <p className="mt-2 whitespace-pre-line text-sm text-slate-700">{p.bio}</p>}
      <p className="mt-2 text-sm">{p.email && <a className="text-navy-600 underline" href={`mailto:${p.email}`}>{p.email}</a>}{p.phone && <> · <a className="text-navy-600" href={`tel:${p.phone}`}>{p.phone}</a></>}</p>
      <button className="mt-2 text-sm font-semibold text-navy-600" onClick={() => setMore(!more)}>{more ? 'Hide' : 'Show'} qualifications and experience</button>
      {more && <PilotDetails pilotId={p.id} />}
      {extra}
    </div>
  )
}

function Applicants({ jobId }: { jobId: string }) {
  const [apps, setApps] = useState<App[] | null>(null)
  const load = () => supabase.from('applications').select('*, pilot:profiles(*)').eq('job_id', jobId).order('created_at').then(({ data }) => setApps((data ?? []) as unknown as App[]))
  useEffect(() => { load() }, [jobId]) // eslint-disable-line react-hooks/exhaustive-deps
  async function setStatus(a: App, status: string) { await supabase.from('applications').update({ status }).eq('id', a.id); load() }
  if (!apps) return <Loading />
  if (!apps.length) return <p className="mt-4 text-sm text-slate-500">No applications yet.</p>
  return (
    <div className="mt-4 space-y-3">
      {apps.map((a) => a.pilot && (
        <PilotCard key={a.id} p={a.pilot} extra={
          <div className="mt-3 space-y-2 border-t pt-3">
            {a.cover_note && <p className="text-sm italic text-slate-700">"{a.cover_note}"</p>}
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="text-slate-500">Applied {fmtDate(a.created_at)} ·</span>
              <Select className="!w-40 !py-1.5" value={a.status} onChange={(e) => setStatus(a, e.target.value)}>{['submitted', 'shortlisted', 'declined', 'hired'].map((s) => <option key={s}>{s}</option>)}</Select>
            </div>
          </div>
        } />
      ))}
    </div>
  )
}

function PilotSearch() {
  const [pilots, setPilots] = useState<Pilot[] | null>(null)
  const [q, setQ] = useState('')
  const [onlyAvail, setOnlyAvail] = useState(true)
  useEffect(() => {
    supabase.from('profiles').select('*').eq('role', 'pilot').eq('visible_to_employers', true).order('updated_at', { ascending: false }).then(({ data }) => setPilots(data ?? []))
  }, [])
  if (!pilots) return <Loading />
  const shown = pilots.filter((p) => (!onlyAvail || p.available) && (!q || `${p.full_name} ${p.region} ${p.ratings.join(' ')} ${p.bio}`.toLowerCase().includes(q.toLowerCase())))
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Input className="!w-80" placeholder="Search region, rating, skill" value={q} onChange={(e) => setQ(e.target.value)} />
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={onlyAvail} onChange={(e) => setOnlyAvail(e.target.checked)} /> Available now</label>
      </div>
      {shown.length === 0 ? <Empty>No pilots match. Pilots appear here once they switch on "Visible to employers".</Empty> : <div className="grid gap-3 md:grid-cols-2">{shown.map((p) => <PilotCard key={p.id} p={p} />)}</div>}
    </div>
  )
}
