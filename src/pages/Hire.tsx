import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { payments, supabase } from '../lib/supabase'
import { today } from '../lib/format'
import { Alert, Button, Card, Field, Input, PageTitle, Select, Textarea } from '../components/ui'

const TYPES = ['Pilots / staff', 'Drone job or service', 'Training for our staff'] as const

export default function Hire() {
  const { profile } = useAuth()
  const [f, setF] = useState({
    request_type: TYPES[0] as string, company: '', contact_name: profile?.full_name ?? '', email: profile?.email ?? '', phone: profile?.phone ?? '',
    location: '', start_date: '', duration: '', people_needed: '', details: '',
  })
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const [err, setErr] = useState('')

  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true); setErr('')
    const id = crypto.randomUUID()
    const { error } = await supabase.from('staff_requests').insert({
      id, ...f, location: f.location || null, start_date: f.start_date || null, duration: f.duration || null,
      people_needed: f.people_needed ? Number(f.people_needed) : null,
    })
    if (error) { setBusy(false); return setErr(error.message) }
    await payments({ action: 'staff-request', request_id: id }).catch(() => undefined)
    setBusy(false); setDone(true)
  }

  if (done) return (
    <div className="mx-auto max-w-xl"><Alert kind="success"><b>Thanks, we've received your request.</b> We'll be in touch within one working day at {f.email}.</Alert>
      <p className="mt-4 text-sm"><Link to="/" className="text-navy-600 underline">Back to home</Link></p></div>
  )

  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle title="Request pilots or a drone job" sub="Need drone pilots on your team, a job done, or training for your staff? Tell us what you need and we'll come back to you with a proposal." />
      <Card>
        <form onSubmit={submit} className="space-y-4">
          <Field label="What do you need?"><Select value={f.request_type} onChange={(e) => setF({ ...f, request_type: e.target.value })}>{TYPES.map((t) => <option key={t}>{t}</option>)}</Select></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Company"><Input required value={f.company} onChange={(e) => setF({ ...f, company: e.target.value })} /></Field>
            <Field label="Your name"><Input required value={f.contact_name} onChange={(e) => setF({ ...f, contact_name: e.target.value })} /></Field>
            <Field label="Email"><Input type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
            <Field label="Phone"><Input type="tel" required value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
            <Field label="Where"><Input value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} /></Field>
            <Field label="Start date"><Input type="date" min={today()} value={f.start_date} onChange={(e) => setF({ ...f, start_date: e.target.value })} /></Field>
            <Field label="How long"><Input placeholder="e.g. 3 weeks, ongoing, one day" value={f.duration} onChange={(e) => setF({ ...f, duration: e.target.value })} /></Field>
            <Field label="People needed"><Input type="number" min={1} value={f.people_needed} onChange={(e) => setF({ ...f, people_needed: e.target.value })} /></Field>
          </div>
          <Field label="Details"><Textarea required rows={6} placeholder="The work, the site, aircraft or sensors needed, licences required…" value={f.details} onChange={(e) => setF({ ...f, details: e.target.value })} /></Field>
          <p className="text-xs text-slate-500">We use these details only to respond to your request. See our <Link to="/privacy" className="underline">privacy policy</Link>.</p>
          {err && <Alert kind="error">{err}</Alert>}
          <Button type="submit" busy={busy}>Send request</Button>
        </form>
      </Card>
    </div>
  )
}
