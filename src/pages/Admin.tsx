import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { payments, supabase, type Tables } from '../lib/supabase'
import { fmtDate, fmtRange, levelLabel, rand, today } from '../lib/format'
import { QualRow } from '../components/PilotProfile'
import { Alert, Badge, Button, Card, Empty, Field, Input, Loading, PageTitle, Select, Textarea, cx, statusLabel, statusTone } from '../components/ui'

type Level = Tables<'course_levels'> & { course: { title: string; slug: string } }
type Session = Tables<'sessions'> & { level: Level }
type Booking = Tables<'bookings'> & { attendees: Tables<'attendees'>[]; session: Session }

const TABS = { bookings: 'Bookings', dates: 'Course dates', courses: 'Courses and prices', requests: 'Requests', employers: 'Employers', documents: 'Verify documents', resources: 'Resources', users: 'Users' } as const

export default function Admin() {
  const [tab, setTab] = useState<keyof typeof TABS>('bookings')
  return (
    <>
      <PageTitle title="Admin" />
      <div className="mb-6 flex flex-wrap gap-2">
        {(Object.keys(TABS) as (keyof typeof TABS)[]).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={cx('rounded-lg px-4 py-2 text-sm font-semibold', tab === t ? 'bg-navy-900 text-white' : 'bg-white ring-1 ring-slate-300')}>{TABS[t]}</button>
        ))}
      </div>
      {tab === 'bookings' && <Bookings />}
      {tab === 'dates' && <Dates />}
      {tab === 'courses' && <Courses />}
      {tab === 'employers' && <Employers />}
      {tab === 'requests' && <Requests />}
      {tab === 'documents' && <Documents />}
      {tab === 'resources' && <ResourcesAdmin />}
      {tab === 'users' && <Users />}
    </>
  )
}

const sessionSelect = '*, level:course_levels(*, course:courses(title, slug))'
const isHeld = (b: Tables<'bookings'>) => b.status === 'paid' || (['pending', 'awaiting_eft'].includes(b.status) && !!b.hold_expires_at && new Date(b.hold_expires_at) > new Date())

function download(name: string, rows: (string | number | null | undefined)[][]) {
  const csv = rows.map((r) => r.map((v) => { const s = v == null ? '' : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s }).join(',')).join('\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
  a.download = name
  a.click()
}

// ---------------------------------------------------------------- bookings
function Bookings() {
  const [rows, setRows] = useState<Booking[] | null>(null)
  const [filter, setFilter] = useState<'active' | 'all'>('active')
  const [q, setQ] = useState('')
  const [msg, setMsg] = useState('')
  const load = () => supabase.from('bookings').select(`*, attendees(*), session:sessions(${sessionSelect})`).order('created_at', { ascending: false }).limit(500)
    .then(({ data }) => setRows((data ?? []) as unknown as Booking[]))
  useEffect(() => { load() }, [])
  if (!rows) return <Loading />

  const shown = rows.filter((b) => (filter === 'all' || isHeld(b)) &&
    (!q || `${b.reference} ${b.contact_name} ${b.email} ${b.company} ${b.session.level.course.title}`.toLowerCase().includes(q.toLowerCase())))

  async function markPaid(b: Booking) {
    if (!confirm(`Mark ${b.reference} as paid (${rand(b.amount_cents)})? The customer gets a confirmation email.`)) return
    try { await payments({ action: 'admin-mark-paid', reference: b.reference }); setMsg(`${b.reference} marked paid.`) } catch (e) { setMsg(String(e)) }
    load()
  }
  async function setStatus(b: Booking, status: string) {
    if (!confirm(`Change ${b.reference} to "${statusLabel(status)}"? ${status === 'refunded' ? 'Remember to process the refund in Paystack or by EFT.' : ''}`)) return
    await supabase.from('bookings').update({ status }).eq('id', b.id)
    load()
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Input className="!w-72" placeholder="Search name, email, reference" value={q} onChange={(e) => setQ(e.target.value)} />
        <Select className="!w-56" value={filter} onChange={(e) => setFilter(e.target.value as 'active' | 'all')}><option value="active">Paid and held seats</option><option value="all">All bookings</option></Select>
        <Button variant="secondary" onClick={() => download(`bookings-${today()}.csv`, [
          ['Reference', 'Status', 'Course', 'Start', 'Contact', 'Email', 'Phone', 'Company', 'Seats', 'Amount', 'Method', 'Attendees', 'Created'],
          ...shown.map((b) => [b.reference, b.status, levelLabel(b.session.level.course.title, b.session.level.name), b.session.start_date, b.contact_name, b.email, b.phone, b.company, b.seats, b.amount_cents / 100, b.payment_method, b.attendees.map((a) => a.full_name).join('; '), b.created_at]),
        ])}>Export CSV</Button>
      </div>
      {msg && <Alert kind="info">{msg}</Alert>}
      {shown.length === 0 ? <Empty>No bookings.</Empty> : (
        <Card className="overflow-x-auto !p-0">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{['Ref', 'Course / date', 'Contact', 'Seats', 'Amount', 'Status', ''].map((h) => <th key={h} className="px-3 py-2">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-slate-100">
              {shown.map((b) => (
                <tr key={b.id} className="align-top">
                  <td className="whitespace-nowrap px-3 py-2 font-mono text-xs">{b.reference}<br /><span className="text-slate-500">{fmtDate(b.created_at)}</span></td>
                  <td className="px-3 py-2">{levelLabel(b.session.level.course.title, b.session.level.name)}<br /><span className="text-slate-500">{fmtRange(b.session.start_date, b.session.end_date)}</span></td>
                  <td className="px-3 py-2">{b.contact_name}{b.company && <> · {b.company}</>}<br /><a className="text-navy-600" href={`mailto:${b.email}`}>{b.email}</a> · {b.phone}
                    <br /><span className="text-xs text-slate-500">{b.attendees.map((a) => a.full_name).join(', ')}</span>
                    {b.notes && <p className="text-xs text-red-700">{b.notes}</p>}</td>
                  <td className="px-3 py-2">{b.seats}</td>
                  <td className="whitespace-nowrap px-3 py-2">{rand(b.amount_cents)}<br /><span className="text-xs text-slate-500">{b.payment_method === 'card' ? 'Online' : 'EFT/invoice'}</span></td>
                  <td className="px-3 py-2"><Badge tone={statusTone(b.status)}>{statusLabel(b.status)}</Badge></td>
                  <td className="space-y-1 whitespace-nowrap px-3 py-2">
                    {b.status !== 'paid' && <Button variant="secondary" className="!px-2 !py-1 text-xs" onClick={() => markPaid(b)}>Mark paid</Button>}
                    {b.status === 'paid' && <Button variant="ghost" className="!px-2 !py-1 text-xs" onClick={() => setStatus(b, 'refunded')}>Refunded</Button>}
                    {b.status !== 'cancelled' && <Button variant="ghost" className="!px-2 !py-1 text-xs" onClick={() => setStatus(b, 'cancelled')}>Cancel</Button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  )
}

// ---------------------------------------------------------------- dates
function Dates() {
  const [sessions, setSessions] = useState<(Session & { bookings: Tables<'bookings'>[] })[] | null>(null)
  const [levels, setLevels] = useState<Level[]>([])
  const [showPast, setShowPast] = useState(false)
  const [form, setForm] = useState({ level_id: '', start_date: '', capacity: 8, min_students: 4, venue: 'Virginia Airport, Durban North', notes: '' })
  const [err, setErr] = useState('')
  const [roster, setRoster] = useState<string | null>(null)

  const load = () => {
    let qy = supabase.from('sessions').select(`${sessionSelect}, bookings(*, attendees(*))`).order('start_date')
    if (!showPast) qy = qy.gte('end_date', today())
    qy.then(({ data }) => setSessions((data ?? []) as unknown as (Session & { bookings: Tables<'bookings'>[] })[]))
  }
  useEffect(load, [showPast]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { supabase.from('course_levels').select('*, course:courses(title, slug, number)').order('sort').then(({ data }) => setLevels((data ?? []) as unknown as Level[])) }, [])

  const level = levels.find((l) => l.id === form.level_id)
  async function add(e: FormEvent) {
    e.preventDefault(); setErr('')
    if (!level) return setErr('Choose a course.')
    const start = new Date(form.start_date + 'T00:00:00')
    const end = new Date(start); end.setDate(start.getDate() + level.days - 1)
    const { error } = await supabase.from('sessions').insert({ ...form, end_date: end.toISOString().slice(0, 10), notes: form.notes || null })
    if (error) return setErr(error.message)
    setForm({ ...form, start_date: '', notes: '' }); load()
  }
  async function update(id: string, patch: Partial<Tables<'sessions'>>) { await supabase.from('sessions').update(patch).eq('id', id); load() }

  if (!sessions) return <Loading />
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <div className="space-y-3">
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={showPast} onChange={(e) => setShowPast(e.target.checked)} /> Show past dates</label>
        {sessions.length === 0 ? <Empty>No dates yet. Add one on the right.</Empty> : sessions.map((s) => {
          const held = s.bookings.filter(isHeld)
          const paid = s.bookings.filter((b) => b.status === 'paid')
          const seats = held.reduce((n, b) => n + b.seats, 0)
          const attendees = paid.flatMap((b) => ((b as unknown as Booking).attendees ?? []).map((a) => ({ ...a, b })))
          return (
            <Card key={s.id}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-bold text-navy-900">{levelLabel(s.level.course.title, s.level.name)}</p>
                  <p className="text-sm text-slate-600">{fmtRange(s.start_date, s.end_date)} · {s.venue}</p>
                  {s.notes && <p className="text-xs text-slate-500">{s.notes}</p>}
                </div>
                <div className="text-right">
                  <Badge tone={statusTone(s.status)}>{s.status}</Badge>
                  <p className={cx('mt-1 text-sm font-semibold', seats < s.min_students && 'text-amber-700')}>{seats} / {s.capacity} seats taken{seats < s.min_students && ` (min ${s.min_students})`}</p>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button variant="secondary" className="!py-1.5 text-xs" onClick={() => setRoster(roster === s.id ? null : s.id)}>Class list ({attendees.length})</Button>
                <Button variant="ghost" className="!py-1.5 text-xs" onClick={() => { const c = prompt('Class size', String(s.capacity)); if (c) update(s.id, { capacity: Number(c) }) }}>Change size</Button>
                {s.status === 'scheduled' && <Button variant="ghost" className="!py-1.5 text-xs" onClick={() => update(s.id, { status: 'closed' })}>Close bookings</Button>}
                {s.status === 'closed' && <Button variant="ghost" className="!py-1.5 text-xs" onClick={() => update(s.id, { status: 'scheduled' })}>Reopen</Button>}
                {s.status !== 'cancelled' && <Button variant="ghost" className="!py-1.5 text-xs text-red-600" onClick={() => confirm('Cancel this date? Contact and refund anyone booked.') && update(s.id, { status: 'cancelled' })}>Cancel date</Button>}
                {held.length === 0 && <Button variant="ghost" className="!py-1.5 text-xs text-red-600" onClick={async () => { if (confirm('Delete this date?')) { await supabase.from('sessions').delete().eq('id', s.id); load() } }}>Delete</Button>}
              </div>
              {roster === s.id && (
                <div className="mt-3 border-t pt-3 text-sm">
                  {attendees.length === 0 ? <p className="text-slate-500">No paid attendees yet.</p> : (
                    <>
                      <ul className="space-y-1">
                        {attendees.map((a) => (
                          <li key={a.id} className="flex items-center justify-between gap-2">
                            <span>{a.full_name} <span className="text-slate-500">· {a.email ?? a.b.email} · {a.b.reference}</span></span>
                            <label className="flex items-center gap-1 text-xs"><input type="checkbox" checked={!!a.attended} onChange={async (e) => { await supabase.from('attendees').update({ attended: e.target.checked }).eq('id', a.id); load() }} /> attended</label>
                          </li>
                        ))}
                      </ul>
                      <Button variant="secondary" className="mt-3 !py-1.5 text-xs" onClick={() => download(`class-${s.start_date}-${s.level.course.slug}.csv`, [['Name', 'Email', 'Booked by', 'Phone', 'Company', 'Reference'], ...attendees.map((a) => [a.full_name, a.email ?? a.b.email, a.b.contact_name, a.b.phone, a.b.company, a.b.reference])])}>Download class list</Button>
                    </>
                  )}
                </div>
              )}
            </Card>
          )
        })}
      </div>
      <Card className="h-fit">
        <h2 className="mb-3 font-bold text-navy-900">Add a date</h2>
        <form onSubmit={add} className="space-y-3">
          <Field label="Course"><Select required value={form.level_id} onChange={(e) => setForm({ ...form, level_id: e.target.value })}><option value="">Choose…</option>{levels.map((l) => <option key={l.id} value={l.id}>{levelLabel(l.course.title, l.name)} ({l.days}d)</option>)}</Select></Field>
          <Field label="Start date" hint={level ? `${level.days}-day course: the end date is set for you.` : undefined}><Input type="date" required min={today()} value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Max class"><Input type="number" min={1} value={form.capacity} onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })} /></Field>
            <Field label="Minimum"><Input type="number" min={1} value={form.min_students} onChange={(e) => setForm({ ...form, min_students: Number(e.target.value) })} /></Field>
          </div>
          <Field label="Venue"><Input value={form.venue} onChange={(e) => setForm({ ...form, venue: e.target.value })} /></Field>
          <Field label="Note (shown in admin only)"><Input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
          {err && <Alert kind="error">{err}</Alert>}
          <Button type="submit" className="w-full">Add date</Button>
        </form>
      </Card>
    </div>
  )
}

// ---------------------------------------------------------------- courses
type CourseRow = Tables<'courses'> & { course_levels: Tables<'course_levels'>[] }
function Courses() {
  const [courses, setCourses] = useState<CourseRow[] | null>(null)
  const [msg, setMsg] = useState('')
  const load = () => supabase.from('courses').select('*, course_levels(*)').order('number').then(({ data }) => setCourses((data ?? []) as CourseRow[]))
  useEffect(() => { load() }, [])
  if (!courses) return <Loading />

  async function saveLevel(l: Tables<'course_levels'>, priceRand: string, days: string, active: boolean) {
    const { error } = await supabase.from('course_levels').update({ price_cents: Math.round(Number(priceRand) * 100), days: Number(days), active }).eq('id', l.id)
    setMsg(error ? error.message : 'Saved.'); load()
  }
  async function saveCourse(c: CourseRow, patch: Partial<Tables<'courses'>>) {
    const { error } = await supabase.from('courses').update(patch).eq('id', c.id)
    setMsg(error ? error.message : 'Saved.'); load()
  }
  async function uploadSyllabus(c: CourseRow, file: File) {
    const path = `${c.slug}-syllabus.pdf`
    const { error } = await supabase.storage.from('syllabi').upload(path, file, { upsert: true, contentType: 'application/pdf' })
    if (error) return setMsg(error.message)
    await saveCourse(c, { syllabus_path: path })
  }

  return (
    <div className="space-y-4">
      {msg && <Alert kind={msg === 'Saved.' ? 'success' : 'error'}>{msg}</Alert>}
      {courses.map((c) => <CourseEditor key={c.id} c={c} onLevel={saveLevel} onCourse={saveCourse} onSyllabus={uploadSyllabus} />)}
    </div>
  )
}

function CourseEditor({ c, onLevel, onCourse, onSyllabus }: {
  c: CourseRow
  onLevel: (l: Tables<'course_levels'>, p: string, d: string, a: boolean) => void
  onCourse: (c: CourseRow, p: Partial<Tables<'courses'>>) => void
  onSyllabus: (c: CourseRow, f: File) => void
}) {
  const [tagline, setTagline] = useState(c.tagline)
  const [summary, setSummary] = useState(c.summary)
  const [outcomes, setOutcomes] = useState(c.outcomes.join('\n'))
  const [open, setOpen] = useState(false)
  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-bold text-navy-900">{c.number}. {c.title}</p>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-1 text-sm"><input type="checkbox" checked={c.active} onChange={(e) => onCourse(c, { active: e.target.checked })} /> Shown on site</label>
          <Button variant="ghost" onClick={() => setOpen(!open)}>{open ? 'Hide text' : 'Edit text'}</Button>
        </div>
      </div>
      <div className="mt-3 space-y-2">
        {c.course_levels.sort((a, b) => a.sort - b.sort).map((l) => <LevelRow key={l.id} l={l} onSave={onLevel} />)}
      </div>
      {open && (
        <div className="mt-4 space-y-3 border-t pt-4">
          <Field label="Tagline"><Input value={tagline} onChange={(e) => setTagline(e.target.value)} /></Field>
          <Field label="Summary"><Textarea value={summary} onChange={(e) => setSummary(e.target.value)} /></Field>
          <Field label="What you will be able to do" hint="One per line."><Textarea rows={6} value={outcomes} onChange={(e) => setOutcomes(e.target.value)} /></Field>
          <Field label="Syllabus PDF" hint={c.syllabus_path ? `Current: ${c.syllabus_path}` : 'None uploaded yet'}><Input type="file" accept="application/pdf" onChange={(e) => e.target.files?.[0] && onSyllabus(c, e.target.files[0])} /></Field>
          <Button onClick={() => onCourse(c, { tagline, summary, outcomes: outcomes.split('\n').map((s) => s.trim()).filter(Boolean) })}>Save text</Button>
        </div>
      )}
    </Card>
  )
}

function LevelRow({ l, onSave }: { l: Tables<'course_levels'>; onSave: (l: Tables<'course_levels'>, p: string, d: string, a: boolean) => void }) {
  const [price, setPrice] = useState(String(l.price_cents / 100))
  const [days, setDays] = useState(String(l.days))
  const [active, setActive] = useState(l.active)
  const dirty = price !== String(l.price_cents / 100) || days !== String(l.days) || active !== l.active
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-lg bg-slate-50 px-3 py-2 text-sm">
      <span className="w-24 font-semibold">{l.name}</span>
      <label className="flex items-center gap-1">R <Input className="!w-28 !py-1.5" type="number" min={0} step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} /></label>
      <label className="flex items-center gap-1"><Input className="!w-16 !py-1.5" type="number" min={1} value={days} onChange={(e) => setDays(e.target.value)} /> days</label>
      <label className="flex items-center gap-1"><input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> bookable</label>
      {dirty && <Button className="!py-1.5" onClick={() => onSave(l, price, days, active)}>Save</Button>}
    </div>
  )
}

// ---------------------------------------------------------------- employers
function Employers() {
  const [rows, setRows] = useState<(Tables<'employers'> & { owner: { email: string | null; full_name: string } | null })[] | null>(null)
  const load = () => supabase.from('employers').select('*').order('approved').order('created_at', { ascending: false }).then(async ({ data }) => {
    const ids = (data ?? []).map((e) => e.owner_id)
    const { data: owners } = await supabase.from('profiles').select('id, email, full_name').in('id', ids.length ? ids : ['00000000-0000-0000-0000-000000000000'])
    setRows((data ?? []).map((e) => ({ ...e, owner: owners?.find((o) => o.id === e.owner_id) ?? null })))
  })
  useEffect(() => { load() }, [])
  if (!rows) return <Loading />
  return rows.length === 0 ? <Empty>No employers have registered yet.</Empty> : (
    <div className="space-y-3">
      {rows.map((e) => (
        <Card key={e.id} className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="font-bold text-navy-900">{e.company_name} {e.approved ? <Badge tone="green">Approved</Badge> : <Badge tone="amber">Waiting</Badge>}</p>
            <p className="text-sm text-slate-600">{e.region} · {e.website} · {e.contact_phone}</p>
            <p className="text-sm text-slate-600">Owner: {e.owner?.full_name} {e.owner?.email && <a className="text-navy-600" href={`mailto:${e.owner.email}`}>{e.owner.email}</a>}</p>
            {e.description && <p className="mt-1 max-w-2xl text-sm">{e.description}</p>}
          </div>
          <Button variant={e.approved ? 'secondary' : 'primary'} onClick={async () => { await supabase.from('employers').update({ approved: !e.approved }).eq('id', e.id); load() }}>{e.approved ? 'Revoke' : 'Approve'}</Button>
        </Card>
      ))}
    </div>
  )
}

// ---------------------------------------------------------------- resources
const blankRes = { title: '', category: 'Guides', summary: '', body: '', course_id: '', published: true, sort: 0 }
function ResourcesAdmin() {
  const [rows, setRows] = useState<Tables<'resources'>[] | null>(null)
  const [courses, setCourses] = useState<Tables<'courses'>[]>([])
  const [form, setForm] = useState<(typeof blankRes & { id?: string; file_path?: string | null }) | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const [err, setErr] = useState('')
  const load = () => supabase.from('resources').select('*').order('sort').then(({ data }) => setRows(data ?? []))
  useEffect(() => { load(); supabase.from('courses').select('*').order('number').then(({ data }) => setCourses(data ?? [])) }, [])
  const courseName = useMemo(() => new Map(courses.map((c) => [c.id, c.title])), [courses])

  async function save(e: FormEvent) {
    e.preventDefault(); setErr('')
    let file_path = form!.file_path ?? null
    if (file) {
      file_path = `${crypto.randomUUID()}-${file.name.replace(/[^\w.-]+/g, '_')}`
      const { error } = await supabase.storage.from('resources').upload(file_path, file)
      if (error) return setErr(error.message)
    }
    const { id, ...rest } = form!
    const row = { ...rest, course_id: rest.course_id || null, file_path }
    const { error } = id ? await supabase.from('resources').update(row).eq('id', id) : await supabase.from('resources').insert(row)
    if (error) return setErr(error.message)
    setForm(null); setFile(null); load()
  }

  if (!rows) return <Loading />
  if (form) return (
    <Card className="mx-auto max-w-2xl">
      <form onSubmit={save} className="space-y-3">
        <Field label="Title"><Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Category"><Input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} /></Field>
          <Field label="Who can see it"><Select value={form.course_id} onChange={(e) => setForm({ ...form, course_id: e.target.value })}><option value="">Everyone (free resource)</option>{courses.map((c) => <option key={c.id} value={c.id}>Students of {c.title}</option>)}</Select></Field>
        </div>
        <Field label="Summary"><Input value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} /></Field>
        <Field label="Content" hint="Use ## for headings and - for bullet points."><Textarea rows={10} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} /></Field>
        <Field label="Attach a file (optional)" hint={form.file_path ? `Current file: ${form.file_path}` : undefined}><Input type="file" onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></Field>
        <div className="flex gap-4 text-sm">
          <label className="flex items-center gap-1"><input type="checkbox" checked={form.published} onChange={(e) => setForm({ ...form, published: e.target.checked })} /> Published</label>
          <label className="flex items-center gap-1">Order <Input className="!w-20 !py-1" type="number" value={form.sort} onChange={(e) => setForm({ ...form, sort: Number(e.target.value) })} /></label>
        </div>
        {err && <Alert kind="error">{err}</Alert>}
        <div className="flex gap-2"><Button type="submit">Save</Button><Button type="button" variant="secondary" onClick={() => setForm(null)}>Cancel</Button></div>
      </form>
    </Card>
  )
  return (
    <div className="space-y-3">
      <Button onClick={() => setForm({ ...blankRes })}>+ Add resource</Button>
      {rows.map((r) => (
        <Card key={r.id} className="flex items-center justify-between gap-3">
          <div><p className="font-semibold">{r.title} {!r.published && <Badge>Draft</Badge>}</p><p className="text-sm text-slate-600">{r.course_id ? `Students of ${courseName.get(r.course_id)}` : `Free · ${r.category}`}{r.file_path && ' · has file'}</p></div>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={() => setForm({ id: r.id, title: r.title, category: r.category, summary: r.summary, body: r.body, course_id: r.course_id ?? '', published: r.published, sort: r.sort, file_path: r.file_path })}>Edit</Button>
            <Button variant="ghost" className="text-red-600" onClick={async () => { if (confirm('Delete this resource?')) { await supabase.from('resources').delete().eq('id', r.id); load() } }}>Delete</Button>
          </div>
        </Card>
      ))}
    </div>
  )
}

// ---------------------------------------------------------------- users
function Users() {
  const [q, setQ] = useState('')
  const [rows, setRows] = useState<Tables<'profiles'>[]>([])
  const search = () => supabase.from('profiles').select('*').or(`email.ilike.%${q.replace(/[%,()]/g, '')}%,full_name.ilike.%${q.replace(/[%,()]/g, '')}%`).order('created_at', { ascending: false }).limit(50).then(({ data }) => setRows(data ?? []))
  useEffect(() => { search() }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="space-y-3">
      <form onSubmit={(e) => { e.preventDefault(); search() }} className="flex gap-2"><Input className="!w-72" placeholder="Search name or email" value={q} onChange={(e) => setQ(e.target.value)} /><Button type="submit" variant="secondary">Search</Button></form>
      <Card className="overflow-x-auto !p-0">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{['Name', 'Email', 'Joined', 'Role'].map((h) => <th key={h} className="px-3 py-2">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((p) => (
              <tr key={p.id}>
                <td className="px-3 py-2">{p.full_name}</td><td className="px-3 py-2">{p.email}</td><td className="px-3 py-2">{fmtDate(p.created_at)}</td>
                <td className="px-3 py-2"><Select className="!w-36 !py-1" value={p.role} onChange={async (e) => {
                  if (!confirm(`Make ${p.email} ${e.target.value}?`)) return
                  const { error } = await supabase.from('profiles').update({ role: e.target.value as Tables<'profiles'>['role'] }).eq('id', p.id)
                  if (error) alert(error.message); search()
                }}>{['pilot', 'employer', 'admin'].map((r) => <option key={r}>{r}</option>)}</Select></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  )
}

// ---------------------------------------------------------------- staff / job requests
function Requests() {
  const [rows, setRows] = useState<Tables<'staff_requests'>[] | null>(null)
  const load = () => supabase.from('staff_requests').select('*').order('created_at', { ascending: false }).then(({ data }) => setRows(data ?? []))
  useEffect(() => { load() }, [])
  if (!rows) return <Loading />
  if (!rows.length) return <Empty>No requests yet. Employers send them from the "Request pilots or a job done" page.</Empty>
  return (
    <div className="space-y-3">
      {rows.map((r) => (
        <Card key={r.id}>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="font-bold text-navy-900">{r.request_type}: {r.company}</p>
              <p className="text-sm text-slate-600">{r.contact_name} · <a className="text-navy-600" href={`mailto:${r.email}`}>{r.email}</a> · <a href={`tel:${r.phone}`}>{r.phone}</a></p>
              <p className="text-sm text-slate-600">{[r.location, r.start_date && `from ${fmtDate(r.start_date)}`, r.duration, r.people_needed && `${r.people_needed} people`].filter(Boolean).join(' · ')}</p>
              <p className="mt-2 whitespace-pre-line text-sm">{r.details}</p>
            </div>
            <div className="space-y-2 text-right">
              <p className="text-xs text-slate-500">{fmtDate(r.created_at)}</p>
              <Select className="!w-36 !py-1.5" value={r.status} onChange={async (e) => { await supabase.from('staff_requests').update({ status: e.target.value }).eq('id', r.id); load() }}>
                {['new', 'in progress', 'quoted', 'won', 'closed'].map((x) => <option key={x}>{x}</option>)}
              </Select>
            </div>
          </div>
          <Field label="Notes"><Textarea rows={2} defaultValue={r.admin_notes ?? ''} onBlur={async (e) => { if (e.target.value !== (r.admin_notes ?? '')) { await supabase.from('staff_requests').update({ admin_notes: e.target.value }).eq('id', r.id); load() } }} /></Field>
        </Card>
      ))}
    </div>
  )
}

// ---------------------------------------------------------------- document verification
function Documents() {
  const [rows, setRows] = useState<(Tables<'qualifications'> & { owner: { full_name: string; email: string | null } | null })[] | null>(null)
  const [all, setAll] = useState(false)
  const load = () => {
    let q = supabase.from('qualifications').select('*, owner:profiles(full_name, email)').order('created_at', { ascending: false }).limit(200)
    if (!all) q = q.eq('verified', false)
    q.then(({ data }) => setRows((data ?? []) as unknown as typeof rows))
  }
  useEffect(load, [all]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!rows) return <Loading />
  return (
    <div className="space-y-3">
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} /> Show verified too</label>
      {rows.length === 0 ? <Empty>No documents waiting to be checked.</Empty> : rows.map((q) => (
        <div key={q.id}>
          <p className="mb-1 text-sm text-slate-600">{q.owner?.full_name} · {q.owner?.email}</p>
          <QualRow q={q} actions={<Button className="!py-1.5 text-xs" variant={q.verified ? 'secondary' : 'primary'} onClick={async () => { await supabase.from('qualifications').update({ verified: !q.verified }).eq('id', q.id); load() }}>{q.verified ? 'Remove verified' : 'Mark verified'}</Button>} />
        </div>
      ))}
    </div>
  )
}
