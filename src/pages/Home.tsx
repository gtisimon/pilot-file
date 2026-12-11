import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase, type Views } from '../lib/supabase'
import { fmtRange, levelLabel, rand } from '../lib/format'
import { ButtonLink, Card } from '../components/ui'

export default function Home() {
  const [next, setNext] = useState<Views<'upcoming_sessions'>[]>([])
  useEffect(() => {
    supabase.from('upcoming_sessions').select('*').eq('status', 'scheduled').gt('seats_left', 0)
      .order('start_date').limit(4).then(({ data }) => setNext(data ?? []))
  }, [])

  return (
    <div className="-mt-8">
      <section className="-mx-4 bg-gradient-to-br from-navy-900 via-navy-800 to-navy-600 px-4 py-16 text-white sm:py-24">
        <div className="mx-auto max-w-6xl">
          <p className="text-sm font-semibold uppercase tracking-widest text-sky-brand">Virginia Airport, Durban North</p>
          <h1 className="mt-3 max-w-3xl text-4xl font-extrabold leading-tight sm:text-5xl">Train. Log. Get hired.</h1>
          <p className="mt-4 max-w-2xl text-lg text-navy-100">
            Practical drone short courses from a SACAA-approved training organisation and a working commercial operator.
            Book a date and pay online in minutes. Then keep your flying hours in the free Pilot File logbook and find drone work.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink to="/courses" className="bg-sky-brand !text-navy-900 hover:bg-sky-300">See courses and dates</ButtonLink>
            <ButtonLink to="/signup" variant="secondary">Get the free logbook</ButtonLink>
          </div>
        </div>
      </section>

      <section className="grid gap-4 py-12 sm:grid-cols-3">
        {[
          ['Short courses', 'Drone Intro, Film & Media, Survey & Mapping, Dock Operations and Drone Care. Small classes, real aircraft.', '/courses'],
          ['Free logbook', 'Log every flight on your phone, even with no signal. Totals by aircraft, BVLOS and night. Export any time.', '/logbook'],
          ['Drone jobs', 'Approved employers post drone work. Show your licence and logged hours, and apply in a tap.', '/jobs'],
        ].map(([t, d, to]) => (
          <Link key={t} to={to}>
            <Card className="h-full transition hover:ring-navy-600">
              <h2 className="text-lg font-bold text-navy-900">{t}</h2>
              <p className="mt-2 text-sm text-slate-600">{d}</p>
            </Card>
          </Link>
        ))}
      </section>

      {next.length > 0 && (
        <section className="pb-12">
          <div className="mb-4 flex items-end justify-between">
            <h2 className="text-2xl font-bold text-navy-900">Next course dates</h2>
            <Link to="/courses" className="text-sm font-semibold text-navy-600">All courses →</Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {next.map((s) => (
              <Card key={s.id!} className="flex items-center justify-between gap-4">
                <div>
                  <p className="font-semibold text-navy-900">{levelLabel(s.course_title!, s.level_name!)}</p>
                  <p className="text-sm text-slate-600">{fmtRange(s.start_date!, s.end_date!)} · {s.seats_left} seats left</p>
                </div>
                <div className="text-right">
                  <p className="font-bold">{rand(s.price_cents)}</p>
                  <Link to={`/book/${s.id}`} className="text-sm font-semibold text-navy-600">Book →</Link>
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}

      <section className="mb-4 grid gap-6 rounded-2xl bg-white p-6 ring-1 ring-slate-200 sm:grid-cols-3">
        <div><p className="font-bold text-navy-900">Focus Air</p><p className="text-sm text-slate-600">SACAA-approved training organisation, SACAA/1174/ATO.</p></div>
        <div><p className="font-bold text-navy-900">Drone Analitix</p><p className="text-sm text-slate-600">Licensed commercial operator, UASOC G1401D.</p></div>
        <div><p className="font-bold text-navy-900">Drone Air</p><p className="text-sm text-slate-600">Aerial film crews working countrywide.</p></div>
      </section>
    </div>
  )
}
