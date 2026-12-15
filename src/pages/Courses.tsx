import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Box, Clock, Info } from 'lucide-react'
import { supabase, type Tables } from '../lib/supabase'
import { rand } from '../lib/format'
import { courseImage, coursePoster, extraPosters } from '../lib/courseArt'
import { PosterCard } from '../components/Posters'
import { Eyebrow, Loading, PageHero } from '../components/ui'

type Course = Tables<'courses'> & { course_levels: Tables<'course_levels'>[] }

export default function Courses() {
  const [courses, setCourses] = useState<Course[] | null>(null)
  useEffect(() => {
    supabase.from('courses').select('*, course_levels(*)').eq('active', true).order('number')
      .then(({ data }) => setCourses((data ?? []) as Course[]))
  }, [])

  return (
    <>
      <PageHero eyebrow="Virginia Airport, Durban North" title={<>Drone short <span className="text-amber-brand">courses</span></>}
        sub="Practical, instructor-led training from a working commercial operator. Small classes, real aircraft. Prices are per person and include VAT." />
      {!courses ? <Loading /> : (
        <div className="grid gap-5 md:grid-cols-2">
          {courses.map((c, i) => {
            const levels = c.course_levels.filter((l) => l.active).sort((a, b) => a.sort - b.sort)
            const from = Math.min(...levels.map((l) => l.price_cents))
            const img = courseImage[c.slug]
            return (
              <Link key={c.id} to={`/courses/${c.slug}`} className={`group flex flex-col overflow-hidden rounded-3xl border border-slate-200/70 bg-white shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-lift ${i === 0 ? 'md:col-span-2 md:flex-row' : ''}`}>
                <div className={`relative overflow-hidden bg-navy-900 ${i === 0 ? 'h-56 md:h-auto md:w-1/2' : 'h-48'}`}>
                  {img ? <img src={img} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover object-[50%_25%] transition duration-700 group-hover:scale-105" /> : <><div className="absolute inset-0 bg-contours" /><div className="absolute -right-10 -top-10 h-56 w-56 rounded-full bg-amber-brand/25 blur-3xl" /><Box className="absolute right-8 top-1/2 h-28 w-28 -translate-y-1/2 text-amber-brand/80" strokeWidth={1.2} /></>}
                  <div className="absolute inset-0 bg-gradient-to-t from-navy-950/90 via-navy-950/30 to-transparent" />
                  <span className="display absolute bottom-3 left-5 text-7xl text-white/90">0{c.number}</span>
                  <span className="absolute right-4 top-4 rounded-full bg-white/90 px-3 py-1 text-xs font-extrabold text-navy-900 backdrop-blur">From {rand(from)}</span>
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <h2 className="text-2xl font-extrabold tracking-tight text-navy-900">{c.title}</h2>
                  <p className="mt-1.5 text-slate-600">{c.tagline}</p>
                  <div className="mt-5 flex flex-wrap gap-2">
                    {levels.map((l) => (
                      <span key={l.id} className="inline-flex items-center gap-2 rounded-xl bg-navy-50 px-3 py-2 text-sm text-navy-800">
                        {l.name !== 'Course' && <b>{l.name}</b>}
                        <span className="inline-flex items-center gap-1 text-navy-600"><Clock size={13} />{l.days} day{l.days > 1 ? 's' : ''}</span>
                        <span className="font-bold">{rand(l.price_cents)}</span>
                      </span>
                    ))}
                  </div>
                  <span className="mt-auto inline-flex items-center gap-1.5 pt-6 text-sm font-bold text-navy-900">See dates and syllabus <ArrowUpRight size={16} className="transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" /></span>
                </div>
              </Link>
            )
          })}
        </div>
      )}
      {courses && courses.length > 0 && (
        <section className="mt-16">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <Eyebrow>Share or print</Eyebrow>
              <h2 className="display mt-2 text-4xl text-navy-900 sm:text-5xl">Course posters</h2>
            </div>
            <p className="max-w-md text-sm text-slate-600">Tap a poster to see it full size and download it.</p>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            <PosterCard poster={{ ...extraPosters[0] }} />
            {courses.filter((c) => coursePoster[c.slug]).map((c) => (
              <PosterCard key={c.id} poster={{ src: coursePoster[c.slug]!, title: c.title }} />
            ))}
            <PosterCard poster={{ ...extraPosters[1] }} />
          </div>
        </section>
      )}
      <div className="mt-8 flex gap-3 rounded-2xl bg-white p-5 text-sm leading-relaxed text-slate-600 ring-1 ring-slate-200/70">
        <Info size={18} className="mt-0.5 shrink-0 text-navy-500" />
        <p>Advanced courses include the Basic days, and Basic graduates can join an Advanced course from Day 3. On-site company training by arrangement.
          Short courses are skills courses. They do not replace the SACAA Remote Pilot Certificate (RPC) and do not on their own authorise commercial drone operations.</p>
      </div>
    </>
  )
}
