import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { payments, supabase, type Tables } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { goToPaystack } from '../lib/checkout'
import { rand } from '../lib/format'
import { isApp, openUrl } from '../lib/native'
import { Markdown } from '../components/Markdown'
import { Alert, Badge, Button, Card, Empty, Input, Loading, PageTitle, PageHero, Spinner, cx } from '../components/ui'

type R = Tables<'resources'> & { course: { title: string } | null }

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'Training', label: 'Free training' },
  { key: 'Tips', label: 'Tips' },
  { key: 'templates', label: 'Templates and checklists' },
  { key: 'Guide', label: 'Guides' },
  { key: 'Link', label: 'Useful links' },
  ...(isApp ? [] : [{ key: 'premium', label: 'Premium' } as const]),
  { key: 'mine', label: 'My purchases' },
] as const
type FilterKey = (typeof FILTERS)[number]['key']

function matches(r: R, f: FilterKey, owned: Set<string>) {
  switch (f) {
    case 'all': return true
    case 'templates': return r.kind === 'Template' || r.kind === 'Checklist'
    case 'premium': return r.price_cents > 0
    case 'mine': return owned.has(r.id)
    case 'Training': return r.kind === 'Training' && r.price_cents === 0
    default: return r.kind === f
  }
}

// Apple and Google only allow digital items to be sold in an app through their own payment systems, so the apps
// don't list premium items the user hasn't already bought. Course bookings are in-person training and are not affected.
const listed = (r: { id: string; price_cents: number }, owned: Set<string>) => !isApp || r.price_cents === 0 || owned.has(r.id)

function PriceBadge({ r, owned }: { r: R | Tables<'resources'>; owned: boolean }) {
  if (r.price_cents === 0) return <Badge tone="green">Free</Badge>
  if (owned) return <Badge tone="blue">In your account</Badge>
  return <Badge tone="amber">{rand(r.price_cents)}</Badge>
}

export default function Resources() {
  const { session } = useAuth()
  const [items, setItems] = useState<R[] | null>(null)
  const [owned, setOwned] = useState<Set<string>>(new Set())
  const [params, setParams] = useSearchParams()
  const filter = (params.get('show') as FilterKey) || 'all'
  const [q, setQ] = useState('')

  useEffect(() => {
    supabase.from('resources').select('*, course:courses(title)').eq('published', true).order('sort')
      .then(({ data }) => setItems((data ?? []) as R[]))
    if (session) {
      supabase.from('resource_purchases').select('resource_id').eq('status', 'paid')
        .then(({ data }) => setOwned(new Set((data ?? []).map((p) => p.resource_id))))
    } else setOwned(new Set())
  }, [session])

  const shown = useMemo(() => {
    if (!items) return []
    const term = q.trim().toLowerCase()
    return items.filter((r) => listed(r, owned) && matches(r, filter, owned)
      && (!term || `${r.title} ${r.summary} ${r.category}`.toLowerCase().includes(term)))
  }, [items, filter, owned, q])

  if (!items) return <Loading />

  const featured = filter === 'all' && !q ? items.filter((r) => r.featured && listed(r, owned)) : []
  const groups = new Map<string, R[]>()
  const featuredIds = new Set(featured.map((r) => r.id))
  for (const r of shown) {
    if (featuredIds.has(r.id)) continue
    const g = r.course ? `Course notes: ${r.course.title}` : r.category
    groups.set(g, [...(groups.get(g) ?? []), r])
  }

  return (
    <>
      <PageHero eyebrow="Learn" title="Training and resources" sub={`Free lessons, tips, templates and useful links for drone pilots.${isApp ? '' : ' Premium guides go deeper.'}`} />
      {!session && <p className="mb-4 text-sm text-slate-600">Booked a course? <Link to="/login?next=/resources" className="font-semibold text-navy-600">Sign in</Link> with your booking email to see your course notes.</p>}

      <div className="mb-6 space-y-3">
        <Input placeholder="Search lessons, tips and templates" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-md" />
        <div className="flex flex-wrap gap-2">
          {FILTERS.filter((f) => f.key !== 'mine' || session).map((f) => (
            <button key={f.key} onClick={() => setParams(f.key === 'all' ? {} : { show: f.key })}
              className={cx('rounded-full px-3 py-1.5 text-sm font-medium ring-1',
                filter === f.key ? 'bg-navy-900 text-white ring-navy-900' : 'bg-white text-slate-700 ring-slate-300 hover:bg-slate-50')}>
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {featured.length > 0 && (
        <section className="mb-8">
          <h2 className="mb-3 text-lg font-bold text-navy-900">Start here</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((r) => <ResourceCard key={r.id} r={r} owned={owned.has(r.id)} highlight />)}
          </div>
        </section>
      )}

      {shown.length === 0 ? <Empty>{filter === 'mine' ? 'You have not bought any premium resources yet.' : 'Nothing matches that yet.'}</Empty> : (
        <div className="space-y-8">
          {[...groups.entries()].map(([g, rs]) => (
            <section key={g}>
              <h2 className="mb-3 text-lg font-bold text-navy-900">{g}</h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {rs.map((r) => <ResourceCard key={r.id} r={r} owned={owned.has(r.id)} />)}
              </div>
            </section>
          ))}
        </div>
      )}
    </>
  )
}

function ResourceCard({ r, owned, highlight }: { r: R; owned: boolean; highlight?: boolean }) {
  const inner = (
    <Card className={cx('h-full transition hover:ring-navy-600', highlight && 'bg-navy-50')}>
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <Badge tone="slate">{r.kind === 'Link' ? 'Link' : r.kind}</Badge>
        <PriceBadge r={r} owned={owned} />
        {r.read_minutes ? <span className="text-xs text-slate-500">{r.read_minutes} min</span> : null}
      </div>
      <p className="font-semibold text-navy-900">{r.title}{r.kind === 'Link' && <span aria-hidden> ↗</span>}</p>
      <p className="mt-1 text-sm text-slate-600">{r.summary}</p>
      {r.file_path && <p className="mt-2 text-xs font-semibold text-navy-600">Includes a download</p>}
    </Card>
  )
  if (r.kind === 'Link' && r.external_url) {
    return <a href={r.external_url} target="_blank" rel="noopener noreferrer">{inner}</a>
  }
  return <Link to={`/resources/${r.id}`}>{inner}</Link>
}

function youTubeEmbed(url: string) {
  const m = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([\w-]{11})/)
  return m ? `https://www.youtube-nocookie.com/embed/${m[1]}` : null
}

export function ResourceView() {
  const { id } = useParams()
  const { session } = useAuth()
  const nav = useNavigate()
  const [params, setParams] = useSearchParams()
  const [r, setR] = useState<Tables<'resources'> | null | undefined>()
  const [locked, setLocked] = useState<string | null>(null)
  const [unlocked, setUnlocked] = useState(false)
  const [busy, setBusy] = useState(false)
  const [checking, setChecking] = useState(false)
  const [err, setErr] = useState('')

  const load = useCallback(async () => {
    const { data } = await supabase.from('resources').select('*').eq('id', id!).maybeSingle()
    setR(data)
    if (!data) return false
    if (data.price_cents === 0) { setUnlocked(true); return true }
    const { data: lk } = await supabase.from('resource_locked').select('body').eq('resource_id', id!).maybeSingle()
    setLocked(lk?.body ?? null)
    setUnlocked(!!lk)
    return !!lk
  }, [id])

  // Load, and when coming back from Paystack, check the payment for up to about two minutes.
  useEffect(() => {
    let stop = false
    ;(async () => {
      const open = await load()
      const purchase = params.get('purchase')
      if (!open && purchase && session) {
        setChecking(true)
        for (let i = 0; i < 30 && !stop; i++) {
          try {
            const res = await payments<{ status?: string }>({ action: 'verify', reference: purchase })
            if (res.status === 'paid') { await load(); break }
          } catch { /* not paid yet */ }
          await new Promise((res) => setTimeout(res, 4000))
        }
        if (!stop) setChecking(false)
      }
    })()
    return () => { stop = true }
  }, [load, params, session])

  if (r === undefined) return <Loading />
  if (!r) return <Empty>This resource isn't available to you. If it's course notes, sign in with the email you booked with.</Empty>

  async function download() {
    setBusy(true)
    const { data, error } = await supabase.storage.from('resources').createSignedUrl(r!.file_path!, 300)
    setBusy(false)
    if (data) openUrl(data.signedUrl)
    else setErr(error?.message ?? 'Could not open the file.')
  }

  async function buy() {
    if (!session) { nav(`/login?next=${encodeURIComponent(`/resources/${id}`)}`); return }
    setErr(''); setBusy(true)
    try {
      const { data: ref, error } = await supabase.rpc('start_resource_purchase', { p_resource: r!.id })
      if (error) throw new Error(error.message)
      const res = await goToPaystack(ref, `/resources/${r!.id}?purchase=${ref}`)
      if (res.status === 'paid') { setParams({}); await load() }
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not start the payment')
    } finally { setBusy(false) }
  }

  if (isApp && r.price_cents > 0 && !unlocked && !checking) return <Empty>This item isn't available in the app.</Empty>

  const video = r.video_url ? youTubeEmbed(r.video_url) : null
  const paid = r.price_cents > 0

  return (
    <div className="mx-auto max-w-3xl">
      <Link to="/resources" className="text-sm text-navy-600">← Training and resources</Link>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Badge tone="slate">{r.kind}</Badge>
        <Badge tone="slate">{r.category}</Badge>
        <PriceBadge r={r} owned={paid && unlocked} />
        {r.read_minutes ? <span className="text-xs text-slate-500">{r.read_minutes} min read</span> : null}
      </div>
      <PageTitle title={r.title} sub={r.summary} />
      {err && <div className="mb-4"><Alert kind="error">{err}</Alert></div>}
      {checking && <div className="mb-4"><Alert><span className="inline-flex items-center gap-2"><Spinner small /> Checking your payment…</span></Alert></div>}

      {paid && !unlocked && (
        <Card className="mb-4 bg-amber-50 ring-amber-200">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-semibold text-navy-900">Premium resource: {rand(r.price_cents)} incl. VAT</p>
              <p className="text-sm text-slate-600">Pay once by card, Instant EFT or other options through Paystack. It stays in your account.</p>
            </div>
            <Button busy={busy} onClick={buy}>{session ? `Buy for ${rand(r.price_cents)}` : 'Sign in to buy'}</Button>
          </div>
        </Card>
      )}

      <Card>
        {video && (
          <div className="mb-4 aspect-video overflow-hidden rounded-lg">
            <iframe src={video} title={r.title} className="h-full w-full" allow="encrypted-media; picture-in-picture" allowFullScreen />
          </div>
        )}
        {r.video_url && !video && <p className="mb-4"><a href={r.video_url} target="_blank" rel="noopener noreferrer" className="font-semibold text-navy-600">Watch the video ↗</a></p>}
        {r.body && <Markdown source={r.body} />}
        {paid && unlocked && locked && <div className="mt-6 border-t border-slate-200 pt-6"><Markdown source={locked} /></div>}
        {r.file_path && unlocked && <Button className="mt-4" busy={busy} onClick={download}>Download file</Button>}
        {r.file_path && !unlocked && <p className="mt-4 text-sm text-slate-500">Includes a download once purchased.</p>}
        {r.external_url && <p className="mt-4"><a href={r.external_url} target="_blank" rel="noopener noreferrer" className="font-semibold text-navy-600">Open the website ↗</a></p>}
      </Card>
      {paid && <p className="mt-4 text-xs text-slate-500">Digital content is available as soon as payment clears. See the <Link to="/terms-of-use" className="underline">terms of use</Link> for refunds on digital content.</p>}
    </div>
  )
}
