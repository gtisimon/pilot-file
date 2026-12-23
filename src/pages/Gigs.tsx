import { Avatar } from '../components/Avatar'
import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { payments, supabase, type Tables } from '../lib/supabase'
import { fmtDate, rand, today } from '../lib/format'
import { Alert, Badge, Button, ButtonLink, Card, Empty, Field, Input, Loading, PageTitle, PageHero, Select, Textarea, cx, statusTone } from '../components/ui'
import ReportLink from '../components/ReportLink'
import { PilotDetails } from '../components/PilotProfile'

type Gig = Tables<'gigs'>
type Bid = Tables<'bids'>
const CATS = ['Photo / video shoot', 'Data capture', 'Survey / mapping', 'Inspection', 'Agriculture', 'Other']

export default function Gigs() {
  const { session } = useAuth()
  const [gigs, setGigs] = useState<Gig[] | null>(null)
  const [counts, setCounts] = useState<Record<string, number>>({})
  const [cat, setCat] = useState('')
  const [q, setQ] = useState('')
  const [view, setView] = useState<'open' | 'mine' | 'bids'>('open')
  const [myBids, setMyBids] = useState<(Bid & { gig: Gig })[]>([])

  useEffect(() => {
    let qy = supabase.from('gigs').select('*').order('created_at', { ascending: false })
    if (view === 'open') qy = qy.eq('status', 'open')
    if (view === 'mine' && session) qy = qy.eq('posted_by', session.user.id)
    qy.then(({ data }) => setGigs(data ?? []))
    supabase.rpc('gig_bid_counts').then(({ data }) => setCounts(Object.fromEntries((data ?? []).map((r) => [r.gig_id, Number(r.bids)]))))
    if (view === 'bids' && session) supabase.from('bids').select('*, gig:gigs(*)').eq('bidder_id', session.user.id).order('created_at', { ascending: false }).then(({ data }) => setMyBids((data ?? []) as unknown as (Bid & { gig: Gig })[]))
  }, [view, session])

  const shown = (gigs ?? []).filter((g) => (!cat || g.category === cat) && (!q || `${g.title} ${g.location} ${g.description}`.toLowerCase().includes(q.toLowerCase())))

  return (
    <>
      <PageHero eyebrow="Marketplace" title="Drone projects" sub="Need aerial photos, video, mapping or an inspection? Post the job free and get quotes from drone pilots and companies."
        action={<ButtonLink to={session ? '/projects/new' : '/login?next=/projects/new'} variant="accent">+ Post a drone job</ButtonLink>} />
      {session && (
        <div className="mb-5 flex flex-wrap gap-2">
          {([['open', 'Open jobs'], ['mine', 'Jobs I posted'], ['bids', 'My bids']] as const).map(([k, l]) => (
            <button key={k} onClick={() => setView(k)} className={cx('rounded-lg px-4 py-2 text-sm font-semibold', view === k ? 'bg-navy-900 text-white' : 'bg-white ring-1 ring-slate-300')}>{l}</button>
          ))}
        </div>
      )}
      {view === 'bids' ? (
        myBids.length === 0 ? <Empty>You haven't bid on any jobs yet.</Empty> : (
          <div className="space-y-3">{myBids.map((b) => (
            <Link key={b.id} to={`/projects/${b.gig_id}`}><Card className="flex items-center justify-between gap-3 transition hover:ring-navy-600">
              <div><p className="font-semibold text-navy-900">{b.gig.title}</p><p className="text-sm text-slate-600">{b.gig.location} · your bid {rand(b.amount_cents)}</p></div>
              <Badge tone={b.status === 'accepted' ? 'green' : statusTone(b.status)}>{b.status}</Badge>
            </Card></Link>
          ))}</div>
        )
      ) : !gigs ? <Loading /> : (
        <>
          <div className="mb-5 grid gap-3 sm:grid-cols-[1fr_220px]">
            <Input placeholder="Search title or place" value={q} onChange={(e) => setQ(e.target.value)} />
            <Select value={cat} onChange={(e) => setCat(e.target.value)}><option value="">All types</option>{CATS.map((c) => <option key={c}>{c}</option>)}</Select>
          </div>
          {shown.length === 0 ? <Empty>{view === 'mine' ? "You haven't posted any jobs." : 'No open jobs right now.'}</Empty> : (
            <div className="grid gap-3 md:grid-cols-2">
              {shown.map((g) => (
                <Link key={g.id} to={`/projects/${g.id}`}>
                  <Card className="h-full transition hover:ring-navy-600">
                    <div className="flex items-start justify-between gap-2"><p className="text-lg font-bold text-navy-900">{g.title}</p><Badge tone="blue">{g.category}</Badge></div>
                    <p className="text-sm text-slate-600">{g.location}{g.preferred_date && ` · ${g.flexible_date ? 'around' : 'on'} ${fmtDate(g.preferred_date)}`}</p>
                    <p className="mt-2 line-clamp-2 text-sm text-slate-700">{g.description}</p>
                    <p className="mt-2 text-xs text-slate-500">{g.budget ? `Budget: ${g.budget} · ` : ''}{counts[g.id] ?? 0} bid{counts[g.id] === 1 ? '' : 's'} · posted {fmtDate(g.created_at)}{g.status !== 'open' && ` · ${g.status}`}</p>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </>
      )}
      <p className="mt-8 text-xs text-slate-500">Commercial drone work in South Africa must be flown by a licensed remote pilot under an operator holding a SACAA ROC/UASOC. Every bid shows the operator certificate it will be flown under. Pilot File introduces clients and operators; the agreement for the work is between them.</p>
    </>
  )
}

export function GigNew() {
  const nav = useNavigate()
  const [f, setF] = useState({ title: '', category: CATS[0], description: '', location: '', preferred_date: '', flexible_date: true, budget: '', deliverables: '', closes_on: '' })
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true); setErr('')
    const { data, error } = await supabase.from('gigs').insert({
      ...f, preferred_date: f.preferred_date || null, closes_on: f.closes_on || null, budget: f.budget || null, deliverables: f.deliverables || null,
    }).select('id').single()
    setBusy(false)
    if (error) return setErr(error.message)
    nav(`/projects/${data.id}`)
  }
  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle title="Post a drone job" sub="Free to post. Pilots and companies send you quotes; you choose one. Your contact details are shared only with the one you accept." />
      <Card>
        <form onSubmit={submit} className="space-y-4">
          <Field label="What do you need?"><Input required placeholder="e.g. Aerial photos of a farm for a sale listing" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Type of job"><Select value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>{CATS.map((c) => <option key={c}>{c}</option>)}</Select></Field>
            <Field label="Where" hint="Town or area is enough; share the exact site later."><Input required value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} /></Field>
            <Field label="Preferred date"><Input type="date" min={today()} value={f.preferred_date} onChange={(e) => setF({ ...f, preferred_date: e.target.value })} /></Field>
            <Field label="Budget (optional)"><Input placeholder="e.g. R3,000 to R5,000" value={f.budget} onChange={(e) => setF({ ...f, budget: e.target.value })} /></Field>
            <Field label="Stop taking bids on (optional)"><Input type="date" min={today()} value={f.closes_on} onChange={(e) => setF({ ...f, closes_on: e.target.value })} /></Field>
            <label className="flex items-center gap-2 self-end pb-3 text-sm"><input type="checkbox" checked={f.flexible_date} onChange={(e) => setF({ ...f, flexible_date: e.target.checked })} /> My date is flexible</label>
          </div>
          <Field label="Describe the job"><Textarea required rows={6} placeholder="The site, what you want captured, any access or safety notes…" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
          <Field label="What you want delivered (optional)"><Textarea rows={3} placeholder="e.g. 20 edited photos, a 60-second video, an orthomosaic and volumes report" value={f.deliverables} onChange={(e) => setF({ ...f, deliverables: e.target.value })} /></Field>
          {err && <Alert kind="error">{err}</Alert>}
          <Button type="submit" busy={busy}>Post job</Button>
        </form>
      </Card>
    </div>
  )
}

type BidWithPilot = Bid & { bidder: Tables<'profiles'> | null }
export function GigDetail() {
  const { id } = useParams()
  const { session, profile } = useAuth()
  const [gig, setGig] = useState<Gig | null | undefined>()
  const [bids, setBids] = useState<BidWithPilot[]>([])
  const [contacts, setContacts] = useState<{ poster_name: string; poster_email: string; poster_phone: string | null; pilot_name: string; pilot_email: string; pilot_phone: string | null; company_name: string | null } | null>(null)
  const [err, setErr] = useState('')
  const load = async () => {
    const { data } = await supabase.from('gigs').select('*').eq('id', id!).maybeSingle()
    setGig(data)
    if (session) {
      const { data: b } = await supabase.from('bids').select('*, bidder:profiles(*)').eq('gig_id', id!).order('amount_cents')
      setBids((b ?? []) as unknown as BidWithPilot[])
      const { data: c } = await supabase.rpc('gig_contacts', { p_gig: id! })
      setContacts(c?.[0] ?? null)
    }
  }
  useEffect(() => { load() }, [id, session]) // eslint-disable-line react-hooks/exhaustive-deps

  if (gig === undefined) return <Loading />
  if (!gig) return <Empty>This job is closed or no longer listed. <Link to="/projects" className="text-navy-600 underline">See open jobs</Link></Empty>
  const mine = session?.user.id === gig.posted_by
  const myBid = bids.find((b) => b.bidder_id === session?.user.id)

  async function accept(b: Bid) {
    if (!window.confirm(`Accept the bid of ${rand(b.amount_cents)}? The other bids will be declined and you'll both get each other's contact details.`)) return
    const { error } = await supabase.rpc('accept_bid', { p_bid: b.id })
    if (error) return setErr(error.message)
    await payments({ action: 'bid-accepted', bid_id: b.id }).catch(() => undefined)
    load()
  }
  async function setStatus(status: string) { await supabase.from('gigs').update({ status }).eq('id', gig!.id); load() }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <div className="space-y-4">
        <Link to="/projects" className="text-sm text-navy-600">← Drone projects</Link>
        <PageTitle title={gig.title} sub={`${gig.category} · ${gig.location}`} />
        <Card className="space-y-3 text-sm text-slate-700">
          <div className="flex flex-wrap gap-2">
            <Badge tone={statusTone(gig.status)}>{gig.status}</Badge>
            {gig.preferred_date && <Badge>{gig.flexible_date ? 'Around' : 'On'} {fmtDate(gig.preferred_date)}</Badge>}
            {gig.budget && <Badge tone="blue">Budget {gig.budget}</Badge>}
            {gig.closes_on && <Badge tone="amber">Bids close {fmtDate(gig.closes_on)}</Badge>}
          </div>
          <p className="whitespace-pre-line">{gig.description}</p>
          {gig.deliverables && <><h2 className="font-bold text-navy-900">Deliverables</h2><p className="whitespace-pre-line">{gig.deliverables}</p></>}
        </Card>

        <ReportLink what="project" />

        {contacts && (
          <Alert kind="success">
            <b>Bid accepted.</b> {mine ? <>Contact {contacts.company_name || contacts.pilot_name}: <a className="underline" href={`mailto:${contacts.pilot_email}`}>{contacts.pilot_email}</a>{contacts.pilot_phone && ` · ${contacts.pilot_phone}`}</>
              : <>Contact the client, {contacts.poster_name}: <a className="underline" href={`mailto:${contacts.poster_email}`}>{contacts.poster_email}</a>{contacts.poster_phone && ` · ${contacts.poster_phone}`}</>}
            <br />Agree the scope, price, timing and insurance in writing before the work starts.
          </Alert>
        )}

        {mine && (
          <Card className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-navy-900">Bids ({bids.length})</h2>
              <div className="flex gap-2">
                {gig.status === 'open' && <Button variant="ghost" onClick={() => window.confirm('Cancel this job?') && setStatus('cancelled')}>Cancel job</Button>}
                {gig.status === 'awarded' && <Button variant="secondary" onClick={() => setStatus('completed')}>Mark completed</Button>}
              </div>
            </div>
            {err && <Alert kind="error">{err}</Alert>}
            {bids.length === 0 ? <p className="text-sm text-slate-500">No bids yet. We'll email you when one comes in.</p> : bids.map((b) => <BidCard key={b.id} b={b} onAccept={gig.status === 'open' && b.status === 'submitted' ? () => accept(b) : undefined} />)}
          </Card>
        )}
      </div>

      {!mine && (
        <aside className="lg:pt-14">
          {!session ? (
            <Card className="space-y-3"><h2 className="font-bold text-navy-900">Quote on this job</h2><p className="text-sm text-slate-600">Sign in or create a free account to send a quote.</p><ButtonLink to={`/login?next=/projects/${gig.id}`}>Sign in</ButtonLink></Card>
          ) : myBid ? (
            <Card className="space-y-2"><h2 className="font-bold text-navy-900">Your bid</h2><p className="text-2xl font-extrabold">{rand(myBid.amount_cents)}</p><Badge tone={myBid.status === 'accepted' ? 'green' : statusTone(myBid.status)}>{myBid.status}</Badge>
              {myBid.status === 'submitted' && <Button variant="ghost" className="text-red-600" onClick={async () => { await supabase.from('bids').update({ status: 'withdrawn' }).eq('id', myBid.id); load() }}>Withdraw bid</Button>}
            </Card>
          ) : gig.status === 'open' ? <BidForm gig={gig} defaultCompany={profile?.headline ?? ''} onDone={load} /> : <Card><p className="text-sm text-slate-600">This job is no longer taking bids.</p></Card>}
        </aside>
      )}
    </div>
  )
}

function BidCard({ b, onAccept }: { b: BidWithPilot; onAccept?: () => void }) {
  const [more, setMore] = useState(false)
  return (
    <div className={cx('rounded-xl p-4 ring-1', b.status === 'accepted' ? 'bg-emerald-50 ring-emerald-300' : 'ring-slate-200')}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-start gap-3">
          <Avatar path={b.bidder?.avatar_path} name={b.company_name || b.bidder?.full_name} size="md" className="!ring-slate-100" />
          <div>
          <p className="font-semibold text-navy-900">{b.company_name || b.bidder?.full_name}</p>
          <p className="text-sm text-slate-600">{[b.bidder?.headline, b.bidder?.region, b.bidder?.rpc_number && `Licence ${b.bidder.rpc_number}`].filter(Boolean).join(' · ')}</p>
          <p className="text-xs text-slate-500">Flown under: {b.operator_certificate}</p>
          </div>
        </div>
        <div className="text-right"><p className="text-xl font-extrabold">{rand(b.amount_cents)}</p><p className="text-xs text-slate-500">{b.includes_vat ? 'incl. VAT' : 'excl. VAT'}{b.timeline && ` · ${b.timeline}`}</p></div>
      </div>
      <p className="mt-2 whitespace-pre-line text-sm">{b.message}</p>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        {b.status !== 'submitted' && <Badge tone={b.status === 'accepted' ? 'green' : 'slate'}>{b.status}</Badge>}
        {onAccept && <Button className="!py-1.5" onClick={onAccept}>Accept this bid</Button>}
        <button className="text-sm font-semibold text-navy-600" onClick={() => setMore(!more)}>{more ? 'Hide' : 'View'} qualifications</button>
      </div>
      {more && b.bidder && <PilotDetails pilotId={b.bidder.id} />}
    </div>
  )
}

function BidForm({ gig, defaultCompany, onDone }: { gig: Gig; defaultCompany: string; onDone: () => void }) {
  const [f, setF] = useState({ amount: '', includes_vat: true, message: '', timeline: '', company_name: defaultCompany, operator_certificate: '' })
  const [confirm, setConfirm] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  async function submit(e: FormEvent) {
    e.preventDefault(); setErr('')
    if (!confirm) return setErr('Please confirm the work will be flown legally.')
    setBusy(true)
    const { data, error } = await supabase.from('bids').insert({
      gig_id: gig.id, amount_cents: Math.round(Number(f.amount) * 100), includes_vat: f.includes_vat, message: f.message,
      timeline: f.timeline || null, company_name: f.company_name || null, operator_certificate: f.operator_certificate,
    }).select('id').single()
    if (error) { setBusy(false); return setErr(error.message) }
    await payments({ action: 'bid-placed', bid_id: data.id }).catch(() => undefined)
    setBusy(false); onDone()
  }
  return (
    <Card>
      <h2 className="mb-3 font-bold text-navy-900">Send a quote</h2>
      <form onSubmit={submit} className="space-y-3">
        <div className="grid grid-cols-[1fr_auto] items-end gap-2">
          <Field label="Your price (R)"><Input type="number" min={1} step="0.01" required value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} /></Field>
          <label className="flex items-center gap-1 pb-3 text-xs"><input type="checkbox" checked={f.includes_vat} onChange={(e) => setF({ ...f, includes_vat: e.target.checked })} /> incl. VAT</label>
        </div>
        <Field label="Company or trading name"><Input value={f.company_name} onChange={(e) => setF({ ...f, company_name: e.target.value })} /></Field>
        <Field label="Operator certificate (ROC/UASOC) it will be flown under" hint="Your own, or the operator you fly for."><Input required placeholder="e.g. UASOC G1401D" value={f.operator_certificate} onChange={(e) => setF({ ...f, operator_certificate: e.target.value })} /></Field>
        <Field label="Timing"><Input placeholder="e.g. Can fly within a week, data in 3 days" value={f.timeline} onChange={(e) => setF({ ...f, timeline: e.target.value })} /></Field>
        <Field label="Message to the client"><Textarea required rows={4} placeholder="How you'll do it, what's included, your experience" value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} /></Field>
        <label className="flex items-start gap-2 text-xs"><input type="checkbox" className="mt-0.5" checked={confirm} onChange={(e) => setConfirm(e.target.checked)} />
          <span>I confirm this work will be flown by a licensed remote pilot under the operator certificate above, with the required permissions and insurance.</span></label>
        {err && <Alert kind="error">{err}</Alert>}
        <Button type="submit" busy={busy} className="w-full">Send quote</Button>
      </form>
    </Card>
  )
}
