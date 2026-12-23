import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { supabase } from '../lib/supabase'
import { fmtRange, hours, levelLabel, rand } from '../lib/format'
import { Alert, Badge, Button, Card, Empty, Field, Input, PageHero, Textarea, cx, statusLabel, statusTone } from '../components/ui'
import { ExperienceEditor, QualificationsEditor } from '../components/PilotProfile'
import { AvatarUploader } from '../components/Avatar'
import DeleteAccount from '../components/DeleteAccount'

type MyBooking = {
  reference: string; status: string; amount_cents: number; seats: number
  session: { start_date: string; end_date: string; level: { name: string; course: { title: string; slug: string } } }
}

const RATINGS = ['RPC Multirotor', 'RPC Fixed-wing', 'BVLOS', 'Night', 'Instructor', 'Thermography', 'Mapping/Survey', 'Film & media', 'DJI Dock / FlightHub 2']

export default function Account() {
  const { profile, refreshProfile } = useAuth()
  const [bookings, setBookings] = useState<MyBooking[]>([])
  const [stats, setStats] = useState<{ total_minutes: number; total_flights: number; bvlos_minutes: number } | null>(null)
  const [form, setForm] = useState(profile!)
  const [saved, setSaved] = useState('')
  const [busy, setBusy] = useState(false)
  const [tab, setTab] = useState<'overview' | 'qualifications' | 'experience'>('overview')

  useEffect(() => { setForm(profile!) }, [profile])
  useEffect(() => {
    supabase.from('bookings')
      .select('reference, status, amount_cents, seats, session:sessions(start_date, end_date, level:course_levels(name, course:courses(title, slug)))')
      .in('status', ['paid', 'awaiting_eft', 'pending'])
      .order('created_at', { ascending: false })
      .then(({ data }) => setBookings((data ?? []) as unknown as MyBooking[]))
    supabase.rpc('pilot_hours', { p_user: profile!.id }).then(({ data }) => setStats(data?.[0] ?? null))
  }, [profile])

  async function save(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    const { error } = await supabase.from('profiles').update({
      full_name: form.full_name, headline: form.headline, phone: form.phone, rpc_number: form.rpc_number, ratings: form.ratings, region: form.region,
      bio: form.bio, experience_years: form.experience_years, available: form.available, visible_to_employers: form.visible_to_employers,
    }).eq('id', form.id)
    setBusy(false)
    setSaved(error ? error.message : 'Saved.')
    await refreshProfile()
  }

  const toggleRating = (r: string) =>
    setForm({ ...form, ratings: form.ratings.includes(r) ? form.ratings.filter((x) => x !== r) : [...form.ratings, r] })

  return (
    <>
      <PageHero eyebrow="My Pilot File" title={`Hi ${profile!.full_name || 'pilot'}`} sub="Your bookings, flying hours and pilot profile." />
      {profile!.role !== 'employer' && (
        <div className="mb-6 flex flex-wrap gap-2">
          {([['overview', 'Overview and about me'], ['qualifications', 'Qualifications'], ['experience', 'Experience']] as const).map(([k, l]) => (
            <button key={k} onClick={() => setTab(k)} className={cx('rounded-lg px-4 py-2 text-sm font-semibold', tab === k ? 'bg-navy-900 text-white' : 'bg-white ring-1 ring-slate-300')}>{l}</button>
          ))}
        </div>
      )}
      {tab === 'qualifications' && <QualificationsEditor uid={profile!.id} />}
      {tab === 'experience' && <ExperienceEditor uid={profile!.id} />}
      {tab === 'overview' && <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <div className="space-y-6">
          <Card>
            <div className="flex items-center justify-between"><h2 className="font-bold text-navy-900">Flying hours</h2><Link to="/logbook" className="text-sm font-semibold text-navy-600">Open logbook →</Link></div>
            <div className="mt-4 grid grid-cols-3 gap-3 text-center">
              {[['Total hours', hours(Number(stats?.total_minutes ?? 0))], ['Flights', String(stats?.total_flights ?? 0)], ['BVLOS hours', hours(Number(stats?.bvlos_minutes ?? 0))]].map(([k, v]) => (
                <div key={k} className="rounded-xl bg-navy-50 p-3"><p className="text-2xl font-extrabold text-navy-900">{v}</p><p className="text-xs text-slate-600">{k}</p></div>
              ))}
            </div>
          </Card>

          <Card>
            <h2 className="mb-3 font-bold text-navy-900">My course bookings</h2>
            {bookings.length === 0 ? (
              <Empty>No bookings yet under {profile!.email}. <Link to="/courses" className="text-navy-600 underline">Browse courses</Link></Empty>
            ) : (
              <ul className="divide-y divide-slate-100">
                {bookings.map((b) => (
                  <li key={b.reference} className="flex items-center justify-between gap-3 py-3">
                    <div>
                      <Link to={`/booking/${b.reference}`} className="font-semibold text-navy-900 hover:underline">{levelLabel(b.session.level.course.title, b.session.level.name)}</Link>
                      <p className="text-sm text-slate-600">{fmtRange(b.session.start_date, b.session.end_date)} · {b.seats} seat{b.seats > 1 ? 's' : ''} · {rand(b.amount_cents)}</p>
                    </div>
                    <Badge tone={statusTone(b.status)}>{statusLabel(b.status)}</Badge>
                  </li>
                ))}
              </ul>
            )}
            {bookings.some((b) => b.status === 'paid') && <p className="mt-3 text-sm"><Link to="/resources" className="font-semibold text-navy-600">Your course notes are under Resources →</Link></p>}
          </Card>
        </div>

        {profile!.role !== 'employer' ? (
          <Card>
            <h2 className="mb-4 font-bold text-navy-900">About me</h2>
            <div className="mb-5 border-b border-slate-100 pb-5"><AvatarUploader uid={profile!.id} name={profile!.full_name} path={profile!.avatar_path} onChange={refreshProfile} /></div>
            <form onSubmit={save} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Full name"><Input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></Field>
                <Field label="Headline"><Input placeholder="e.g. RPL multirotor pilot, mapping and inspections" value={form.headline ?? ''} onChange={(e) => setForm({ ...form, headline: e.target.value })} /></Field>
                <Field label="Mobile"><Input value={form.phone ?? ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
                <Field label="RPC number (if licensed)"><Input value={form.rpc_number ?? ''} onChange={(e) => setForm({ ...form, rpc_number: e.target.value })} /></Field>
                <Field label="Region"><Input placeholder="e.g. Durban, KZN" value={form.region ?? ''} onChange={(e) => setForm({ ...form, region: e.target.value })} /></Field>
                <Field label="Years flying"><Input type="number" min={0} value={form.experience_years ?? ''} onChange={(e) => setForm({ ...form, experience_years: e.target.value ? Number(e.target.value) : null })} /></Field>
              </div>
              <div>
                <span className="mb-1 block text-sm font-medium text-slate-700">Ratings and skills</span>
                <div className="flex flex-wrap gap-2">
                  {RATINGS.map((r) => (
                    <button type="button" key={r} onClick={() => toggleRating(r)} className={`rounded-full px-3 py-1 text-xs font-semibold ring-1 ${form.ratings.includes(r) ? 'bg-navy-900 text-white ring-navy-900' : 'ring-slate-300'}`}>{r}</button>
                  ))}
                </div>
              </div>
              <Field label="About you" hint="What you fly, what work you do, and what you're looking for."><Textarea value={form.bio ?? ''} onChange={(e) => setForm({ ...form, bio: e.target.value })} /></Field>
              <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={form.available} onChange={(e) => setForm({ ...form, available: e.target.checked })} className="mt-0.5" /> Available for work</label>
              <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={form.visible_to_employers} onChange={(e) => setForm({ ...form, visible_to_employers: e.target.checked })} className="mt-0.5" />
                <span>Visible to employers. Approved employers can find your profile and logged hours. Your individual logbook entries stay private.</span></label>
              {saved && <Alert kind={saved === 'Saved.' ? 'success' : 'error'}>{saved}</Alert>}
              <Button type="submit" busy={busy}>Save profile</Button>
            </form>
          </Card>
        ) : (
          <Card><div className="mb-5 border-b border-slate-100 pb-5"><AvatarUploader uid={profile!.id} name={profile!.full_name} path={profile!.avatar_path} onChange={refreshProfile} /></div><h2 className="font-bold text-navy-900">Employer account</h2><p className="mt-2 text-sm text-slate-600">Manage your company, jobs and applicants on the <Link to="/employer" className="text-navy-600 underline">employer page</Link>.</p></Card>
        )}
      </div>}
      {tab === 'overview' && <DeleteAccount />}
    </>
  )
}
