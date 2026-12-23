import { isApp } from '../lib/native'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, BadgeCheck, BookOpen, Briefcase, CalendarCheck, CloudOff, FileDown, GraduationCap, LayoutGrid, MapPin, Plane, ShieldCheck, Users } from 'lucide-react'
import { supabase, type Views } from '../lib/supabase'
import { fmtRange, rand } from '../lib/format'
import { ButtonLink, DateBlock, Eyebrow, Seats } from '../components/ui'

type Session = Views<'upcoming_sessions'>

export default function Home() {
  const [next, setNext] = useState<Session[]>([])
  useEffect(() => {
    supabase.from('upcoming_sessions').select('*').eq('status', 'scheduled').gt('seats_left', 0)
      .order('start_date').limit(5).then(({ data }) => setNext(data ?? []))
  }, [])
  const first = next[0]

  return (
    <div className="-mt-8">
      {/* HERO */}
      <section className="bleed overflow-hidden bg-navy-950 text-white">
        <img src="/img/durban-harbour-aerial.webp" alt="" className="pointer-events-none absolute inset-0 h-full w-full scale-105 object-cover object-[70%_40%]" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-navy-950 via-navy-950/80 to-navy-950/10" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-navy-950 via-transparent to-navy-950/50" />
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-60 [mask-image:radial-gradient(ellipse_at_70%_40%,black,transparent_70%)]" />
        <p className="pointer-events-none absolute bottom-4 right-4 hidden text-[10px] font-bold uppercase tracking-[0.2em] text-white/40 sm:block">Durban harbour · shot by Drone Air</p>

        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 pb-16 pt-12 sm:pb-24 sm:pt-20 lg:grid-cols-[1.15fr_1fr]">
          <div>
            <p className="inline-flex items-center gap-2.5 rounded-full bg-white/5 py-1.5 pl-2 pr-4 text-xs font-bold text-navy-100 ring-1 ring-white/10">
              <span className="h-2 w-2 animate-pulse-dot rounded-full bg-emerald-400" />
              SACAA-approved training · Virginia Airport, Durban
            </p>
            <h1 className="display mt-6 text-[64px] sm:text-[96px] lg:text-[112px]">
              Train.<br />Log.<br /><span className="bg-gradient-to-r from-amber-brand to-amber-soft bg-clip-text text-transparent">Get hired.</span>
            </h1>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-navy-100/85">
              Practical drone courses from a working commercial operator. Book a date and pay online in minutes, then keep every flight in your free logbook and find paid drone work.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink to="/courses" variant="accent" className="!h-12 !px-6 !text-[15px]">See courses and dates <ArrowRight size={18} /></ButtonLink>
              <ButtonLink to="/signup" variant="light" className="!h-12 !px-6 !text-[15px]">Get the free logbook</ButtonLink>
            </div>
            <dl className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-white/10 pt-6">
              {[['SACAA/1174/ATO', 'Approved training'], ['UASOC G1401D', 'Commercial operator'], ['Max 8', 'Pilots per class']].map(([v, k]) => (
                <div key={k}><dt className="text-[10px] font-semibold uppercase tracking-wider text-navy-300 sm:text-[11px]">{k}</dt><dd className="mt-1 font-display text-base font-bold tracking-wide text-white sm:text-xl">{v}</dd></div>
              ))}
            </dl>
          </div>

          {/* Product visual */}
          <div className="relative mx-auto w-full max-w-md lg:max-w-none">
            {first && <BoardingPass s={first} />}
            <LogbookPreview />
          </div>
        </div>
      </section>

      {/* WHAT YOU GET */}
      <section className="py-16 sm:py-24">
        <div className="max-w-2xl">
          <Eyebrow>One home for your flying</Eyebrow>
          <h2 className="display mt-3 text-5xl text-navy-900 sm:text-6xl">Everything a drone pilot needs</h2>
          <p className="mt-4 text-lg text-slate-600">From your first hover to your first paid job. Free to join, and it works on your phone even with no signal.</p>
        </div>
        <div className="mt-10 grid gap-4 md:grid-cols-6">
          <Feature to="/courses" className="md:col-span-4 md:row-span-2 bg-navy-900 text-white" dark image="/img/pilot-flying.webp" icon={GraduationCap} title="Short courses" text="Drone Intro, Film & Media, Survey & Mapping, Dock Operations and Drone Care. Small classes, real aircraft and instructors who fly for a living.">
            <div className="mt-8 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {['Drone Intro', 'Film & Media', 'Survey & Mapping', 'Dock Operations', 'Drone Care'].map((c, i) => (
                <span key={c} className="flex items-center gap-2 rounded-lg bg-white/5 px-3 py-2.5 text-sm font-semibold ring-1 ring-white/10"><span className="font-display text-amber-brand">0{i + 1}</span>{c}</span>
              ))}
              <span className="flex items-center justify-between gap-2 rounded-lg bg-amber-brand px-3 py-2.5 text-sm font-bold text-on-accent">Book now<ArrowRight size={15} /></span>
            </div>
            <div className="mt-6 flex items-center justify-center">
              <span className="flex items-center gap-4 rounded-2xl bg-white px-5 py-3 shadow-card">
                <img src="/img/focus-air-logo.webp" alt="Focus Air" width={655} height={358} className="h-12 w-auto" />
                <span className="border-l border-slate-200 pl-4 text-left text-xs font-semibold leading-snug text-slate-600">Courses run by<br /><b className="text-navy-900">Focus Air</b> SACAA/1174/ATO</span>
              </span>
            </div>
          </Feature>
          <Feature to="/logbook" className="md:col-span-2" icon={BookOpen} title="Free logbook" text="SACAA Part 101 logbook on your phone. Works offline, totals by aircraft, BVLOS and night." />
          <Feature to="/jobs" className="md:col-span-2" icon={Briefcase} title="Drone jobs" text="Approved employers post work. Show your licence and hours and apply in a tap." />
          <Feature to="/projects" className="md:col-span-3" icon={Plane} title="Drone projects" text="Anyone can post a drone job. Licensed operators send quotes, the client picks one." />
          <Feature to="/resources" className="md:col-span-3" icon={LayoutGrid} title="Training resources" text={isApp ? 'Free lessons, checklists, templates and tips for drone pilots.' : 'Free lessons, checklists and templates, plus premium guides when you want to go deeper.'} />
        </div>
      </section>

      {/* NEXT DATES */}
      {next.length > 0 && (
        <section className="pb-16 sm:pb-24">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <Eyebrow>Upcoming departures</Eyebrow>
              <h2 className="display mt-3 text-5xl text-navy-900">Next course dates</h2>
            </div>
            <Link to="/courses" className="inline-flex items-center gap-1.5 text-sm font-bold text-navy-600 hover:text-navy-900">All courses <ArrowRight size={16} /></Link>
          </div>
          <div className="mt-8 overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-card">
            {next.map((s, i) => (
              <Link key={s.id!} to={`/book/${s.id}`} className={`group flex items-center gap-4 p-4 transition hover:bg-navy-50/50 sm:gap-6 sm:px-6 ${i ? 'border-t border-slate-100' : ''}`}>
                <DateBlock date={s.start_date!} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold text-navy-900 sm:text-lg">{s.course_title}</p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-500">
                    {s.level_name !== 'Course' && <span className="rounded-md bg-navy-50 px-1.5 py-0.5 text-xs font-bold text-navy-700">{s.level_name}</span>}
                    <span>{fmtRange(s.start_date!, s.end_date!)}</span>
                    <span className="hidden sm:inline">{s.days} day{s.days! > 1 ? 's' : ''}</span>
                  </p>
                  <div className="mt-2 sm:hidden"><Seats left={s.seats_left ?? 0} /></div>
                </div>
                <div className="hidden w-40 sm:block"><Seats left={s.seats_left ?? 0} /></div>
                <div className="text-right">
                  <p className="font-display text-2xl font-bold text-navy-900">{rand(s.price_cents)}</p>
                  <p className="inline-flex items-center gap-1 text-xs font-bold text-navy-600 group-hover:text-accent-deep">Book <ArrowUpRight size={14} /></p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* HOW IT WORKS */}
      <section className="bleed overflow-hidden bg-white py-16 sm:py-24">
        <div className="pointer-events-none absolute inset-0 bg-dots [mask-image:linear-gradient(to_bottom,black,transparent)]" />
        <div className="relative mx-auto max-w-6xl px-4">
          <Eyebrow>How it works</Eyebrow>
          <h2 className="display mt-3 text-5xl text-navy-900">Booked in minutes. Flying by the weekend.</h2>
          <div className="mt-12 grid items-center gap-12 lg:grid-cols-[1fr_1.05fr]">
          <ol className="space-y-8">
            {[
              [CalendarCheck, 'Pick a date and pay', 'Choose your course and date, add your team, and pay by card on Paystack or by EFT.'],
              [MapPin, 'Train at Virginia Airport', 'A classroom day and real flying with an instructor. Aircraft, batteries and notes are included.'],
              [BadgeCheck, 'Log it and get hired', 'Your hours go into your logbook and profile, ready for employers and clients to see.'],
            ].map(([Icon, t, d], i) => {
              const I = Icon as typeof MapPin
              return (
                <li key={t as string} className="relative flex gap-5">
                  <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-navy-900 text-amber-brand shadow-lift"><I size={24} /></span>
                  <div>
                    <p className="font-display text-sm font-bold tracking-[0.2em] text-accent-deep">STEP 0{i + 1}</p>
                    <h3 className="text-xl font-extrabold text-navy-900">{t as string}</h3>
                    <p className="mt-1.5 leading-relaxed text-slate-600">{d as string}</p>
                  </div>
                </li>
              )
            })}
          </ol>
          <figure className="relative overflow-hidden rounded-3xl shadow-lift">
            <img src="/img/classroom-virginia.webp" alt="The Focus Air classroom at Virginia Airport" className="aspect-[4/3] w-full object-cover" loading="lazy" />
            <figcaption className="absolute inset-x-3 bottom-3 flex items-center gap-3 rounded-2xl bg-white/90 p-3 pr-4 backdrop-blur">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-brand text-on-accent"><MapPin size={18} /></span>
              <span><span className="block text-sm font-extrabold text-navy-900">Focus Air classroom</span><span className="block text-xs text-slate-500">Virginia Airport (FAVG), Durban North</span></span>
            </figcaption>
          </figure>
          </div>
        </div>
      </section>

      {/* WHO IS BEHIND IT */}
      <section className="py-16 sm:py-24">
        <div className="grid gap-4 md:grid-cols-3">
          {[
            [ShieldCheck, 'Focus Air', 'SACAA-approved training organisation', 'SACAA/1174/ATO'],
            [Plane, 'Drone Analitix', 'Licensed commercial drone operator', 'UASOC G1401D'],
            [Users, 'Drone Air', 'Aerial film crews working countrywide', 'Film & media'],
          ].map(([Icon, n, d, tag]) => {
            const I = Icon as typeof Plane
            return (
              <div key={n as string} className="flex items-start gap-4 rounded-2xl border border-slate-200/70 bg-white p-6 shadow-card">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-navy-50 text-navy-700"><I size={20} /></span>
                <div>
                  <p className="text-lg font-extrabold text-navy-900">{n as string}</p>
                  <p className="text-sm text-slate-600">{d as string}</p>
                  <p className="mt-2 inline-block rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-600">{tag as string}</p>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* CTA */}
      <section className="relative mb-4 overflow-hidden rounded-3xl bg-navy-900 px-6 py-12 text-white sm:px-12 sm:py-16">
        <div className="pointer-events-none absolute inset-0 bg-contours" />
        <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-amber-brand/25 blur-3xl" />
        <div className="relative flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
          <div>
            <h2 className="display text-5xl sm:text-6xl">Your logbook. <span className="text-amber-brand">Free for life.</span></h2>
            <p className="mt-3 max-w-xl text-navy-100/85">Log flights offline, print for SACAA every 90 days, and export whenever you like. No card needed.</p>
            <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold text-navy-100">
              <li className="flex items-center gap-2"><CloudOff size={16} className="text-amber-brand" />Works offline</li>
              <li className="flex items-center gap-2"><FileDown size={16} className="text-amber-brand" />Print and CSV export</li>
              <li className="flex items-center gap-2"><ShieldCheck size={16} className="text-amber-brand" />Part 101 fields</li>
            </ul>
          </div>
          <ButtonLink to="/signup" variant="accent" className="!h-12 shrink-0 !px-7 !text-[15px]">Create my free account <ArrowRight size={18} /></ButtonLink>
        </div>
      </section>
    </div>
  )
}

function Feature({ to, icon: Icon, title, text, className, dark, image, children }: { to: string; icon: typeof Plane; title: string; text: string; className?: string; dark?: boolean; image?: string; children?: React.ReactNode }) {
  return (
    <Link to={to} className={`group relative overflow-hidden rounded-2xl p-6 transition duration-300 hover:-translate-y-1 hover:shadow-lift sm:p-8 ${dark ? '' : 'border border-slate-200/70 bg-white shadow-card'} ${className ?? ''}`}>
      {image && <img src={image} alt="" className="pointer-events-none absolute inset-0 h-full w-full object-cover object-[70%_30%] transition duration-700 group-hover:scale-105" />}
      {image && <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-navy-950 via-navy-950/85 to-navy-950/20" />}
      {dark && !image && <div className="pointer-events-none absolute inset-0 bg-contours" />}
      {dark && <div className="pointer-events-none absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-navy-500/40 blur-3xl" />}
      <div className="relative">
        <div className="flex items-start justify-between">
          <span className={`flex h-12 w-12 items-center justify-center rounded-xl ${dark ? 'bg-amber-brand text-on-accent' : 'bg-navy-900 text-amber-brand'}`}><Icon size={22} /></span>
          <ArrowUpRight className={`transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 ${dark ? 'text-white/50 group-hover:text-amber-brand' : 'text-slate-300 group-hover:text-navy-900'}`} />
        </div>
        <h3 className={`mt-6 font-extrabold ${dark ? 'text-3xl' : 'text-xl text-navy-900'}`}>{title}</h3>
        <p className={`mt-2 leading-relaxed ${dark ? 'max-w-lg text-navy-100/80' : 'text-slate-600'}`}>{text}</p>
        {children}
      </div>
    </Link>
  )
}

function BoardingPass({ s }: { s: Session }) {
  return (
    <Link to={`/book/${s.id}`} className="relative z-10 block animate-float rounded-2xl bg-white text-navy-900 shadow-[0_30px_80px_-20px_rgb(0_0_0/0.6)] transition hover:scale-[1.01] lg:-rotate-2">
      <div className="flex items-center justify-between rounded-t-2xl bg-amber-brand px-5 py-2.5 text-on-accent">
        <span className="text-[11px] font-extrabold uppercase tracking-[0.2em]">Next course</span>
        <Plane size={16} />
      </div>
      <div className="grid grid-cols-[1fr_auto] gap-4 p-5">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Course</p>
          <p className="truncate text-lg font-extrabold">{s.course_title}</p>
          <div className="mt-4 grid grid-cols-2 gap-4">
            <div><p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Dates</p><p className="text-sm font-bold">{fmtRange(s.start_date!, s.end_date!)}</p></div>
            <div><p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">From</p><p className="text-sm font-bold">FAVG Durban</p></div>
          </div>
        </div>
        <div className="flex flex-col items-end justify-between border-l border-dashed border-slate-200 pl-4">
          <p className="font-display text-3xl font-bold">{rand(s.price_cents)}</p>
          <span className="inline-flex items-center gap-1 rounded-lg bg-navy-900 px-3 py-1.5 text-xs font-bold text-white">Book <ArrowRight size={13} /></span>
        </div>
      </div>
      <div className="flex items-center justify-between border-t border-dashed border-slate-200 px-5 py-3">
        <Seats left={s.seats_left ?? 0} />
        <span className="font-mono text-[10px] tracking-widest text-slate-400">PF·{s.id!.slice(0, 6).toUpperCase()}</span>
      </div>
    </Link>
  )
}

function LogbookPreview() {
  const bars = [30, 52, 40, 68, 46, 80, 62, 90, 74, 58, 84, 100]
  return (
    <div className="glass relative -mt-6 ml-auto hidden w-[92%] sm:block rounded-2xl p-5 shadow-2xl lg:-mt-4 lg:w-[88%] lg:rotate-1" aria-hidden>
      <div className="flex items-center justify-between">
        <p className="flex items-center gap-2 text-sm font-bold"><BookOpen size={16} className="text-amber-brand" />My logbook</p>
        <span className="flex items-center gap-1.5 rounded-full bg-emerald-400/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300"><CloudOff size={11} />Offline ready</span>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2">
        {[['48:30', 'Total'], ['12:05', 'BVLOS'], ['126', 'Flights']].map(([v, k]) => (
          <div key={k} className="rounded-xl bg-white/5 px-3 py-2.5 ring-1 ring-white/10">
            <p className="font-display text-2xl font-bold">{v}</p>
            <p className="text-[10px] font-bold uppercase tracking-wider text-navy-300">{k}</p>
          </div>
        ))}
      </div>
      <div className="mt-4 flex h-16 items-end gap-1.5">
        {bars.map((h, i) => <span key={i} className="flex-1 rounded-t bg-gradient-to-t from-navy-500/60 to-amber-brand" style={{ height: `${h}%`, opacity: 0.35 + i / 18 }} />)}
      </div>
      <p className="mt-2 text-[10px] font-semibold uppercase tracking-wider text-navy-300">Hours per month · example</p>
    </div>
  )
}
