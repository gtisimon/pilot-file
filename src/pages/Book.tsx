import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Capacitor } from '@capacitor/core'
import { Browser } from '@capacitor/browser'
import { payments, supabase, type Views } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { fmtRange, levelLabel, rand } from '../lib/format'
import { Alert, Button, Card, Empty, Field, Input, Loading, cx } from '../components/ui'

type Attendee = { full_name: string; email: string }

export default function Book() {
  const { sessionId } = useParams()
  const { session: auth, profile } = useAuth()
  const nav = useNavigate()
  const [s, setS] = useState<Views<'upcoming_sessions'> | null | undefined>()
  const [contact, setContact] = useState({ name: '', email: '', phone: '', company: '', vat: '' })
  const [attendees, setAttendees] = useState<Attendee[]>([{ full_name: '', email: '' }])
  const [method, setMethod] = useState<'card' | 'invoice'>('card')
  const [agree, setAgree] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [ref, setRef] = useState<string | null>(null) // set once the seat is held, so a retry doesn't double-book

  useEffect(() => {
    supabase.from('upcoming_sessions').select('*').eq('id', sessionId!).maybeSingle().then(({ data }) => setS(data))
  }, [sessionId])

  useEffect(() => {
    if (profile) {
      setContact((c) => ({ ...c, name: c.name || profile.full_name, email: c.email || (profile.email ?? ''), phone: c.phone || (profile.phone ?? '') }))
      setAttendees((a) => (a.length === 1 && !a[0].full_name ? [{ full_name: profile.full_name, email: profile.email ?? '' }] : a))
    }
  }, [profile])

  if (s === undefined) return <Loading />
  if (!s || s.status !== 'scheduled') return <Empty>This date is not open for booking. <Link to="/courses" className="text-navy-600 underline">Choose another date</Link></Empty>

  const seatsLeft = s.seats_left ?? 0
  const total = (s.price_cents ?? 0) * attendees.length
  const setAtt = (i: number, k: keyof Attendee, v: string) => setAttendees(attendees.map((a, j) => (j === i ? { ...a, [k]: v } : a)))

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError('')
    if (!agree) return setError('Please accept the booking terms.')
    setBusy(true)
    try {
      let reference = ref
      if (!reference) {
        const { data, error } = await supabase.rpc('create_booking', {
          p_session_id: s!.id!,
          p_contact_name: contact.name,
          p_email: contact.email,
          p_phone: contact.phone,
          p_company: contact.company,
          p_vat_number: contact.vat,
          p_payment_method: method,
          p_attendees: attendees.map((a) => ({ full_name: a.full_name, email: a.email })),
        })
        if (error) throw new Error(error.message)
        reference = data![0].reference
        setRef(reference)
      }
      const r = reference!
      if (method === 'invoice') {
        // The seat is held either way; the email is a courtesy and is retried from the booking page.
        await payments({ action: 'start', reference: r }).catch(() => undefined)
        return nav(`/booking/${r}`)
      }
      const native = Capacitor.isNativePlatform()
      const res = await payments<{ authorization_url?: string }>({
        action: 'start',
        reference: r,
        callback_url: `${native ? import.meta.env.VITE_SITE_URL : window.location.origin}/booking/${r}`,
      })
      if (res.authorization_url) {
        if (native) {
          await Browser.open({ url: res.authorization_url })
          nav(`/booking/${r}?watch=1`)
        } else {
          window.location.href = res.authorization_url
        }
      } else {
        nav(`/booking/${r}`)
      }
    } catch (err) {
      const m = err instanceof Error ? err.message : ''
      setError(ref || m.includes('non-2xx')
        ? 'Your seat is held, but we could not open the payment page. Please try again in a moment.'
        : m || 'Something went wrong. Please try again.')
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-8 lg:grid-cols-[1fr_360px]">
      <fieldset disabled={!!ref} className="min-w-0 space-y-6">
        <div>
          <Link to={`/courses/${s.course_slug}`} className="text-sm font-bold text-navy-600 hover:text-navy-900">← Back to course</Link>
          <p className="mt-4 text-xs font-extrabold uppercase tracking-[0.18em] text-accent-deep">Checkout</p>
          <h1 className="display mt-1 text-4xl text-navy-900 sm:text-5xl">{levelLabel(s.course_title!, s.level_name!)}</h1>
          <p className="mt-1 text-slate-600">{fmtRange(s.start_date!, s.end_date!)} · {s.venue}</p>
        </div>

        <Card className="space-y-4">
          <h2 className="flex items-center gap-3 text-lg font-extrabold text-navy-900"><Step n={1} />Your details</h2>
          {!auth && <p className="text-sm text-slate-600">Already have an account? <Link to={`/login?next=/book/${sessionId}`} className="text-navy-600 underline">Sign in</Link> to fill this in for you. You don't need one to book.</p>}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name"><Input required value={contact.name} onChange={(e) => setContact({ ...contact, name: e.target.value })} autoComplete="name" /></Field>
            <Field label="Mobile number"><Input required type="tel" value={contact.phone} onChange={(e) => setContact({ ...contact, phone: e.target.value })} autoComplete="tel" /></Field>
            <Field label="Email" hint="Your confirmation goes here."><Input required type="email" value={contact.email} onChange={(e) => setContact({ ...contact, email: e.target.value })} autoComplete="email" /></Field>
            <Field label="Company (optional)"><Input value={contact.company} onChange={(e) => setContact({ ...contact, company: e.target.value })} autoComplete="organization" /></Field>
          </div>
        </Card>

        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-3 text-lg font-extrabold text-navy-900"><Step n={2} />Who is attending?</h2>
            <span className="text-sm text-slate-500">{seatsLeft} seats left</span>
          </div>
          {attendees.map((a, i) => (
            <div key={i} className="grid items-end gap-3 sm:grid-cols-[1fr_1fr_auto]">
              <Field label={`Attendee ${i + 1} name`}><Input required value={a.full_name} onChange={(e) => setAtt(i, 'full_name', e.target.value)} /></Field>
              <Field label="Email (optional)"><Input type="email" value={a.email} onChange={(e) => setAtt(i, 'email', e.target.value)} /></Field>
              {attendees.length > 1 && <Button type="button" variant="ghost" onClick={() => setAttendees(attendees.filter((_, j) => j !== i))}>Remove</Button>}
            </div>
          ))}
          {attendees.length < seatsLeft && (
            <Button type="button" variant="secondary" onClick={() => setAttendees([...attendees, { full_name: '', email: '' }])}>+ Add another person</Button>
          )}
        </Card>

        <Card className="space-y-3">
          <h2 className="flex items-center gap-3 text-lg font-extrabold text-navy-900"><Step n={3} />How would you like to pay?</h2>
          {([
            ['card', 'Pay now online', 'Card, Apple Pay, Capitec Pay or EFT through Paystack. Your seat is confirmed straight away.'],
            ['invoice', 'Company invoice / EFT', 'We hold your seat for 48 hours and email our banking details. Your seat is confirmed when the payment arrives.'],
          ] as const).map(([v, t, d]) => (
            <label key={v} className={cx('flex cursor-pointer gap-3 rounded-xl p-4 ring-1 transition', method === v ? 'bg-accent-wash ring-2 ring-amber-brand' : 'ring-slate-200 hover:ring-slate-300')}>
              <input type="radio" name="method" checked={method === v} onChange={() => setMethod(v)} className="mt-1" />
              <span><span className="block font-semibold">{t}</span><span className="text-sm text-slate-600">{d}</span></span>
            </label>
          ))}
          {method === 'invoice' && (
            <Field label="Company VAT number (optional)"><Input value={contact.vat} onChange={(e) => setContact({ ...contact, vat: e.target.value })} /></Field>
          )}
        </Card>
      </fieldset>

      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="overflow-hidden rounded-3xl border border-slate-200/70 bg-white shadow-lift">
          <div className="relative bg-navy-900 px-6 py-5 text-white">
            <div className="absolute inset-0 bg-contours" />
            <p className="relative text-[11px] font-extrabold uppercase tracking-[0.2em] text-amber-brand">Your booking</p>
            <p className="relative mt-1 text-lg font-extrabold leading-snug">{levelLabel(s.course_title!, s.level_name!)}</p>
            <p className="relative mt-1 text-sm text-navy-200">{fmtRange(s.start_date!, s.end_date!)}</p>
          </div>
          <div className="space-y-4 p-6">
          <div className="flex justify-between text-sm text-slate-600"><span>{rand(s.price_cents)} × {attendees.length} {attendees.length === 1 ? 'person' : 'people'}</span><span>{rand(total)}</span></div>
          <div className="flex items-end justify-between border-t border-dashed border-slate-200 pt-4"><span className="font-bold text-navy-900">Total</span><span className="font-display text-4xl font-bold text-navy-900">{rand(total)}</span></div>
          <p className="text-xs text-slate-500">Prices include VAT.</p>
          <label className="flex gap-2 text-sm">
            <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5" />
            <span>I accept the <Link to="/terms" target="_blank" className="text-navy-600 underline">booking terms and refund policy</Link>.</span>
          </label>
          {error && <Alert kind="error">{error}</Alert>}
          {ref && <p className="text-xs text-slate-500">Seat held under booking {ref}.</p>}
          <Button type="submit" variant="accent" busy={busy} className="!h-12 w-full !text-[15px]">{method === 'card' ? `Pay ${rand(total)}` : 'Hold my seat'}</Button>
          {method === 'card' && <p className="text-center text-xs text-slate-500">You'll pay on Paystack's secure page. We never see your card details.</p>}
          </div>
        </div>
      </aside>
    </form>
  )
}

const Step = ({ n }: { n: number }) => <span className="flex h-7 w-7 items-center justify-center rounded-full bg-navy-900 font-display text-sm font-bold text-amber-brand">{n}</span>
