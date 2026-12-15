import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Backpack, Check, Clock, FileDown, MapPin, PackageCheck, Target, UserCheck, Users } from 'lucide-react'
import { supabase, type Tables, type Views } from '../lib/supabase'
import { fmtRange, rand } from '../lib/format'
import { courseImage, courseImagePos, coursePoster } from '../lib/courseArt'
import { PosterCard } from '../components/Posters'
import { Badge, ButtonLink, Card, DateBlock, Empty, Loading, Seats } from '../components/ui'

type Course = Tables<'courses'> & { course_levels: Tables<'course_levels'>[] }

function Section({ icon: Icon, title, items, cols }: { icon: typeof Check; title: string; items: string[]; cols?: boolean }) {
  if (!items.length) return null
  return (
    <section>
      <h3 className="flex items-center gap-2.5 text-lg font-extrabold text-navy-900">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-navy-900 text-amber-brand"><Icon size={16} /></span>{title}
      </h3>
      <ul className={`mt-4 grid gap-x-6 gap-y-2.5 text-[15px] text-slate-700 ${cols ? 'sm:grid-cols-2' : ''}`}>
        {items.map((i) => (
          <li key={i} className="flex gap-2.5"><Check size={18} className="mt-0.5 shrink-0 text-emerald-500" strokeWidth={2.5} /><span>{i}</span></li>
        ))}
      </ul>
    </section>
  )
}

export default function CourseDetail() {
  const { slug } = useParams()
  const [course, setCourse] = useState<Course | null | undefined>()
  const [sessions, setSessions] = useState<Views<'upcoming_sessions'>[]>([])

  useEffect(() => {
    supabase.from('courses').select('*, course_levels(*)').eq('slug', slug!).maybeSingle()
      .then(({ data }) => setCourse(data as Course | null))
    supabase.from('upcoming_sessions').select('*').eq('course_slug', slug!).order('start_date')
      .then(({ data }) => setSessions(data ?? []))
  }, [slug])

  if (course === undefined) return <Loading />
  if (!course) return <Empty>That course was not found. <Link className="text-navy-600 underline" to="/courses">See all courses</Link></Empty>

  const levels = course.course_levels.filter((l) => l.active).sort((a, b) => a.sort - b.sort)
  const syllabusUrl = course.syllabus_path
    ? supabase.storage.from('syllabi').getPublicUrl(course.syllabus_path).data.publicUrl
    : null
  const img = courseImage[course.slug]
  const nextOpen = sessions.find((s) => (s.seats_left ?? 0) > 0 && s.status === 'scheduled')

  return (
    <>
      <section className="bleed -mt-8 mb-10 overflow-hidden bg-navy-950 text-white">
        {img && <img src={img} alt="" style={{ objectPosition: courseImagePos[course.slug] }} className="absolute inset-0 h-full w-full object-cover opacity-50" />}
        <div className="absolute inset-0 bg-gradient-to-r from-navy-950 via-navy-950/90 to-navy-950/50" />
        <div className="absolute inset-0 bg-contours opacity-60" />
        <div className="relative mx-auto max-w-6xl px-4 pb-12 pt-8 sm:pb-16">
          <Link to="/courses" className="inline-flex items-center gap-1.5 text-sm font-bold text-navy-200 hover:text-white"><ArrowLeft size={16} />All courses</Link>
          <div className="mt-6 flex items-start gap-5">
            <span className="display hidden text-[120px] leading-[0.8] text-amber-brand sm:block">0{course.number}</span>
            <div className="max-w-3xl">
              <h1 className="display text-5xl sm:text-7xl">{course.title}</h1>
              <p className="mt-3 text-xl font-semibold text-amber-soft">{course.tagline}</p>
              <p className="mt-4 max-w-2xl leading-relaxed text-navy-100/85">{course.summary}</p>
            </div>
          </div>
          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:max-w-3xl">
            {levels.map((l) => (
              <div key={l.id} className="glass rounded-2xl p-5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-navy-200">{l.name === 'Course' ? 'Course fee' : l.name}</p>
                  <p className="inline-flex items-center gap-1.5 text-xs font-bold text-navy-200"><Clock size={13} />{l.days} day{l.days > 1 ? 's' : ''}</p>
                </div>
                <p className="mt-1 font-display text-4xl font-bold">{rand(l.price_cents)}</p>
                <p className="mt-1 text-sm text-navy-100/75">{l.format}</p>
              </div>
            ))}
          </div>
          {nextOpen && (
            <div className="mt-8 flex flex-wrap items-center gap-3 lg:hidden">
              <ButtonLink to={`/book/${nextOpen.id}`} variant="accent">Book {fmtRange(nextOpen.start_date!, nextOpen.end_date!)} <ArrowRight size={16} /></ButtonLink>
              <a href="#dates" className="text-sm font-bold text-navy-100 underline underline-offset-4">See all dates</a>
            </div>
          )}
        </div>
      </section>

      <div className="grid gap-8 lg:grid-cols-[1fr_400px]">
        <Card className="space-y-10 !p-6 sm:!p-8">
          <Section icon={Target} title="What you will be able to do" items={course.outcomes} cols />
          {levels.filter((l) => l.extra_outcomes.length).map((l) => (
            <Section key={l.id} icon={Target} title={`${l.name} adds`} items={l.extra_outcomes} cols />
          ))}
          <div className="grid gap-10 sm:grid-cols-2">
            <Section icon={Users} title="Who it is for" items={course.audience} />
            <Section icon={UserCheck} title="Entry requirements" items={course.requirements} />
            <Section icon={PackageCheck} title="What is included" items={course.included} />
            <Section icon={Backpack} title="What to bring" items={course.bring} />
          </div>
          {syllabusUrl && (
            <a href={syllabusUrl} target="_blank" rel="noreferrer" className="flex items-center gap-4 rounded-2xl bg-navy-50 p-4 transition hover:bg-navy-100">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy-900 text-amber-brand"><FileDown size={20} /></span>
              <span><span className="block font-extrabold text-navy-900">Download the full syllabus</span><span className="text-sm text-slate-600">PDF, day-by-day programme</span></span>
            </a>
          )}
        </Card>

        <aside id="dates" className="scroll-mt-24 lg:sticky lg:top-24 lg:self-start">
          <div className="overflow-hidden rounded-3xl border border-slate-200/70 bg-white shadow-lift">
            <div className="flex items-center justify-between bg-navy-900 px-6 py-4 text-white">
              <h2 className="display text-2xl">Choose a date</h2>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-navy-200"><MapPin size={13} />FAVG Durban</span>
            </div>
            {sessions.length === 0 ? (
              <p className="p-6 text-sm text-slate-600">No dates are open right now. Email us and we will let you know when the next one is set.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {sessions.map((s) => {
                  const full = (s.seats_left ?? 0) <= 0 || s.status !== 'scheduled'
                  return (
                    <li key={s.id!} className="flex items-center gap-4 px-5 py-4">
                      <DateBlock date={s.start_date!} />
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-navy-900">{fmtRange(s.start_date!, s.end_date!)}</p>
                        <p className="text-xs text-slate-500">{s.level_name === 'Course' ? '' : s.level_name + ' · '}{rand(s.price_cents)}</p>
                        <div className="mt-1.5">{full ? <Badge tone="red">Full</Badge> : <Seats left={s.seats_left ?? 0} />}</div>
                      </div>
                      {!full && <ButtonLink to={`/book/${s.id}`} variant="accent" className="!h-10 shrink-0 !px-4">Book</ButtonLink>}
                    </li>
                  )
                })}
              </ul>
            )}
            <p className="border-t border-slate-100 bg-slate-50 px-6 py-3 text-xs text-slate-500">Pay by card on Paystack or by EFT. Prices include VAT.</p>
          </div>
          {coursePoster[course.slug] && (
            <div className="mt-6">
              <p className="mb-2 text-xs font-bold uppercase tracking-[0.14em] text-slate-500">Course poster</p>
              <PosterCard poster={{ src: coursePoster[course.slug]!, title: course.title }} className="mx-auto max-w-sm lg:max-w-none" />
            </div>
          )}
        </aside>
      </div>
    </>
  )
}
