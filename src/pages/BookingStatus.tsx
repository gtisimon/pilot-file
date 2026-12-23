import { useCallback, useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { payments, supabase } from '../lib/supabase'
import { Browser } from '@capacitor/browser'
import { isApp } from '../lib/native'
import { useAuth } from '../lib/auth'
import { fmtRange, levelLabel, rand } from '../lib/format'
import { Alert, Badge, ButtonLink, Card, Empty, Loading, Spinner, statusLabel, statusTone } from '../components/ui'

type B = {
  reference: string; status: string; amount_cents: number; seats: number; payment_method: string; contact_name: string
  email: string; course_title: string; level_name: string; start_date: string; end_date: string; venue: string; hold_expires_at: string | null
}

export default function BookingStatus() {
  const { reference } = useParams()
  const [params] = useSearchParams()
  const { session } = useAuth()
  const [b, setB] = useState<B | null | undefined>()
  const [checking, setChecking] = useState(false)

  const load = useCallback(async () => {
    const { data } = await supabase.rpc('get_booking', { p_reference: reference! })
    setB((data?.[0] as B) ?? null)
    return (data?.[0] as B | undefined)?.status
  }, [reference])

  useEffect(() => {
    let stop = false
    ;(async () => {
      let status = await load()
      // Make sure the EFT hold email went out (the server only sends it once).
      if (status === 'awaiting_eft') payments({ action: 'start', reference }).catch(() => undefined)
      // Coming back from Paystack (or watching from the app): check the payment for up to about two minutes.
      const returning = params.has('reference') || params.has('trxref') || params.has('watch')
      if (status === 'pending' && returning) {
        setChecking(true)
        for (let i = 0; i < 30 && !stop && status === 'pending'; i++) {
          try { await payments({ action: 'verify', reference }) } catch { /* not paid yet */ }
          status = await load()
          if (status !== 'pending') break
          await new Promise((r) => setTimeout(r, 4000))
        }
        setChecking(false)
        if (isApp && status === 'paid') Browser.close().catch(() => undefined)
      }
    })()
    return () => { stop = true }
  }, [load, params, reference])

  if (b === undefined) return <Loading />
  if (!b) return <Empty>We couldn't find booking {reference}. Check the reference in your email, or contact us.</Empty>

  return (
    <div className="mx-auto max-w-xl space-y-6">
      {b.status === 'paid' && <Alert kind="success"><b>You're booked.</b> A confirmation is on its way to {b.email}.</Alert>}
      {b.status === 'awaiting_eft' && <Alert kind="warn"><b>Your seat is held for 48 hours.</b> We've emailed our banking details to {b.email}. Use <b>{b.reference}</b> as the payment reference.</Alert>}
      {b.status === 'pending' && (checking
        ? <Alert><span className="flex items-center gap-2"><Spinner small /> Checking your payment with Paystack…</span></Alert>
        : <Alert kind="warn">We haven't received this payment yet. If you paid, it can take a minute to show. Otherwise, your seat is held until {new Date(b.hold_expires_at!).toLocaleTimeString('en-ZA', { hour: '2-digit', minute: '2-digit' })}.</Alert>)}
      {(b.status === 'expired' || b.status === 'cancelled') && <Alert kind="error">This booking is {b.status}. <Link to="/courses" className="underline">Book again</Link>.</Alert>}

      <Card className="space-y-3">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-navy-900">Booking {b.reference}</h1>
          <Badge tone={statusTone(b.status)}>{statusLabel(b.status)}</Badge>
        </div>
        <dl className="grid grid-cols-[110px_1fr] gap-y-2 text-sm">
          <dt className="text-slate-500">Course</dt><dd>{levelLabel(b.course_title, b.level_name)}</dd>
          <dt className="text-slate-500">Dates</dt><dd>{fmtRange(b.start_date, b.end_date)}, starting 08:30</dd>
          <dt className="text-slate-500">Venue</dt><dd>{b.venue}</dd>
          <dt className="text-slate-500">Seats</dt><dd>{b.seats}</dd>
          <dt className="text-slate-500">Total</dt><dd className="font-semibold">{rand(b.amount_cents)} incl. VAT</dd>
        </dl>
      </Card>

      {b.status === 'paid' && !session && (
        <Card>
          <h2 className="font-bold text-navy-900">Get your course notes and free logbook</h2>
          <p className="mt-1 text-sm text-slate-600">Create a free Pilot File account with {b.email} to see this booking, download your course notes and log your flights.</p>
          <ButtonLink to="/signup" className="mt-4">Create my free account</ButtonLink>
        </Card>
      )}
    </div>
  )
}
