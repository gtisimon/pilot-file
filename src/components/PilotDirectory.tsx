import { useEffect, useState, type ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import { SlidersHorizontal } from 'lucide-react'
import { supabase, type Tables } from '../lib/supabase'
import { hours } from '../lib/format'
import { LICENCE_TAGS, PROVINCES, SPECIALTIES, hasSpecialty, inProvince } from '../lib/pilotSkills'
import { Avatar } from './Avatar'
import { PilotDetails } from './PilotProfile'
import { Alert, Badge, Button, Empty, Input, Loading, Select, cx } from './ui'

export type Pilot = Tables<'profiles'>

export function PilotCard({ p, extra }: { p: Pilot; extra?: ReactNode }) {
  const [h, setH] = useState<{ total_minutes: number; total_flights: number; bvlos_minutes: number } | null>(null)
  const [more, setMore] = useState(false)
  useEffect(() => { supabase.rpc('pilot_hours', { p_user: p.id }).then(({ data }) => setH(data?.[0] ?? null)) }, [p.id])
  return (
    <div className="rounded-xl bg-white p-4 ring-1 ring-slate-200">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-start gap-3">
          <Avatar path={p.avatar_path} name={p.full_name} size="md" className="!ring-slate-100" />
          <div>
          <p className="font-semibold text-navy-900">{p.full_name}</p>
          {p.headline && <p className="text-sm text-navy-700">{p.headline}</p>}
          <p className="text-sm text-slate-600">{[p.region, p.rpc_number && `RPC ${p.rpc_number}`, p.experience_years != null && `${p.experience_years} yrs flying`].filter(Boolean).join(' · ')}</p>
          </div>
        </div>
        {h && <p className="text-sm"><b>{hours(Number(h.total_minutes))}</b> h logged · {String(h.total_flights)} flights<br /><span className="text-slate-500">{hours(Number(h.bvlos_minutes))} h BVLOS</span></p>}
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

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick}
      className={cx('min-h-10 rounded-full px-4 py-2 text-sm font-bold ring-1 transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-brand/40',
        on ? 'bg-navy-900 text-white ring-navy-900' : 'bg-white text-navy-900 ring-slate-300 hover:ring-navy-500')}>
      {children}
    </button>
  )
}

/** Pilots who are visible to employers, with filters kept in the address so a filtered list can be bookmarked or shared. */
export function PilotDirectory() {
  const [pilots, setPilots] = useState<Pilot[] | null>(null)
  const [err, setErr] = useState('')
  const [params, setParams] = useSearchParams()
  useEffect(() => {
    supabase.from('profiles').select('*').eq('role', 'pilot').eq('visible_to_employers', true).order('updated_at', { ascending: false })
      .then(({ data, error }) => { if (error) setErr(error.message); setPilots(data ?? []) })
  }, [])

  const list = (k: string) => (params.get(k) ?? '').split(',').filter(Boolean)
  const work = list('work').filter((k) => SPECIALTIES.some((s) => s.key === k))
  const needs = list('needs').filter((k) => (LICENCE_TAGS as readonly string[]).includes(k))
  const province = PROVINCES.some((p) => p.name === params.get('province')) ? params.get('province')! : ''
  // Typed text lives in state (the address updates a beat later, which would drop letters).
  const [q, setQ] = useState(params.get('q') ?? '')
  const everyone = params.get('all') === '1'
  const active = work.length + needs.length + (province ? 1 : 0) + (q ? 1 : 0)

  const set = (k: string, v: string) => setParams((old) => {
    const next = new URLSearchParams(old)
    if (v) next.set(k, v); else next.delete(k)
    return next
  }, { replace: true })
  const flip = (k: string, cur: string[], v: string) => set(k, (cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v]).join(','))
  const clear = () => { setQ(''); setParams(everyone ? { all: '1' } : {}, { replace: true }) }

  if (err) return <Alert kind="error">{err}</Alert>
  if (!pilots) return <Loading />

  const needle = q.trim().toLowerCase()
  // Everything except the type of work, so each work button can show how many pilots it would give.
  const base = pilots.filter((p) =>
    (everyone || p.available)
    && needs.every((n) => p.ratings.includes(n))
    && (!province || inProvince(p.region, province))
    && (!needle || [p.full_name, p.headline, p.region, p.bio, ...p.ratings].join(' ').toLowerCase().includes(needle)))
  const shown = work.length ? base.filter((p) => work.some((k) => hasSpecialty(p, k))) : base

  return (
    <div className="space-y-5">
      <section aria-label="Filter pilots" className="space-y-5 rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card sm:p-6">
        <div>
          <p className="mb-2.5 text-[13px] font-bold text-navy-900">What kind of pilot do you need?</p>
          <div className="flex flex-wrap gap-2">
            <Chip on={work.length === 0} onClick={() => set('work', '')}>All pilots <span className="opacity-60">{base.length}</span></Chip>
            {SPECIALTIES.map((s) => (
              <Chip key={s.key} on={work.includes(s.key)} onClick={() => flip('work', work, s.key)}>
                {s.label} <span className="opacity-60">{base.filter((p) => hasSpecialty(p, s.key)).length}</span>
              </Chip>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-2.5 text-[13px] font-bold text-navy-900">Must have</p>
          <div className="flex flex-wrap gap-2">
            {LICENCE_TAGS.map((n) => <Chip key={n} on={needs.includes(n)} onClick={() => flip('needs', needs, n)}>{n.replace('RPC ', '')}</Chip>)}
          </div>
        </div>
        <div className="grid items-center gap-3 sm:grid-cols-[1fr_220px_auto]">
          <Input type="search" aria-label="Search pilots" placeholder="Search name, town or skill" value={q} onChange={(e) => { setQ(e.target.value); set('q', e.target.value) }} />
          <Select aria-label="Province" value={province} onChange={(e) => set('province', e.target.value)}>
            <option value="">All provinces</option>
            {PROVINCES.map((p) => <option key={p.name}>{p.name}</option>)}
          </Select>
          <label className="flex min-h-11 items-center gap-2 text-sm font-semibold text-navy-900"><input type="checkbox" className="h-4 w-4" checked={!everyone} onChange={(e) => set('all', e.target.checked ? '' : '1')} /> Available now</label>
        </div>
      </section>

      <div className="flex min-h-9 items-center justify-between gap-3">
        <p className="text-sm font-semibold text-slate-600" aria-live="polite">{shown.length} pilot{shown.length === 1 ? '' : 's'}{everyone ? '' : ' available'}</p>
        {active > 0 && <Button variant="ghost" className="!h-9 !px-3" onClick={clear}><SlidersHorizontal size={15} />Clear filters</Button>}
      </div>
      {shown.length === 0
        ? <Empty>{pilots.length === 0 ? 'No pilots yet. Pilots appear here once they switch on "Visible to employers".' : `No pilots match these filters. Try removing one${everyone ? '' : ', or untick "Available now"'}.`}</Empty>
        : <div className="grid gap-3 md:grid-cols-2">{shown.map((p) => <PilotCard key={p.id} p={p} />)}</div>}
    </div>
  )
}
