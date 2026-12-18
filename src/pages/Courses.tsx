import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Award, Box, Clock, Info, MapPin, Users } from 'lucide-react'
import { supabase, type Tables } from '../lib/supabase'
import { rand } from '../lib/format'
import { allPosters, courseImage, courseImagePos } from '../lib/courseArt'
import { PosterCard } from '../components/Posters'
import { Eyebrow, Loading } from '../components/ui'

type Course = Tables<'courses'> & { course_levels: Tables<'course_levels'>[] }

export default function Courses() {
  const [courses, setCourses] = useState<Course[] | null>(null)
  useEffect(() => {
    supabase.from('courses').select('*, course_levels(*)').eq('active', true).order('number')
      .then(({ data }) => setCourses((data ?? []) as Course[]))
  }, [])

  return (
    <>
      <section className="bleed -mt-8 h-[560px] overflow-hidden bg-navy-950 text-white sm:h-[500px]">
        <img src="/img/durban-harbour-aerial.webp" alt="" className="absolute inset-0 h-full w-full object-cover object-[50%_40%]" />
        <div className="absolute inset-0 bg-gradient-to-r from-navy-950/90 via-navy-950/55 to-navy-950/10" />
        <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-navy-950/85 to-transparent" />
        <div className="relative mx-auto flex h-full max-w-[1520px] flex-col justify-end px-4 pb-12 lg:px-10 lg:pb-14">
          <Eyebrow light>Virginia Airport, Durban North</Eyebrow>
          <h1 className="display mt-4 max-w-4xl text-6xl sm:text-8xl">Drone short <span className="text-amber-brand">courses</span></h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-white/80 sm:text-lg">Practical, instructor-led training from a working commercial operator. Small classes, real aircraft.</p>
          <div className="mt-7 flex flex-wrap gap-x-8 gap-y-2.5 text-sm font-semibold text-white/85">
            <span className="inline-flex items-center gap-2"><Award size={17} className="text-[#EC9566]" />{courses?.length || 7} courses, including two build-your-own-drone courses</span>
            <span className="inline-flex items-center gap-2"><Users size={17} className="text-[#EC9566]" />Small classes</span>
            <span className="inline-flex items-center gap-2"><MapPin size={17} className="text-[#EC9566]" />Classroom and airfield in Durban</span>
          </div>
        </div>
      </section>
      <div className="bleed"><div className="mx-auto max-w-[1520px] px-4 lg:px-10">
      {!courses ? <div className="pt-10"><Loading /></div> : (
        <div className="mt-6 grid gap-4 sm:mt-10 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
          {courses.map((c, i) => {
            const levels = c.course_levels.filter((l) => l.active).sort((a, b) => a.sort - b.sort)
            const from = Math.min(...levels.map((l) => l.price_cents))
            const img = courseImage[c.slug]
            const big = i < 2
            return (
              <Link key={c.id} to={`/courses/${c.slug}`} className={`group relative block h-[460px] overflow-hidden rounded-[1.75rem] bg-navy-900 shadow-card transition duration-300 hover:shadow-lift sm:h-[480px] ${big ? 'lg:h-[600px]' : ''} ${i === 0 ? 'sm:col-span-2' : ''} ${i > 0 && i === courses.length - 1 && courses.length % 3 === 1 ? 'lg:col-span-2' : ''}`}>
                {img
                  ? <img src={img} alt="" loading={i < 2 ? 'eager' : 'lazy'} style={{ objectPosition: courseImagePos[c.slug] ?? '50% 30%' }} className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-[1.04]" />
                  : <><div className="absolute inset-0 bg-contours" /><Box className="absolute right-10 top-1/3 h-32 w-32 text-amber-brand/80" strokeWidth={1.2} /></>}
                <div className="absolute inset-0 bg-gradient-to-t from-navy-950 via-navy-950/60 to-navy-950/0" />
                <span className="absolute right-5 top-5 rounded-full bg-white/90 px-3 py-1 text-xs font-extrabold text-navy-900">From {rand(from)}</span>
                <div className="absolute inset-x-0 bottom-0 p-6 text-white sm:p-8">
                  <span className="display text-5xl text-[#EC9566] sm:text-6xl">0{c.number}</span>
                  <h2 className={`display mt-2 text-4xl ${i === 0 ? 'lg:text-6xl' : big ? 'lg:text-5xl' : ''}`}>{c.title.replace(/ Course$/, '')}</h2>
                  <p className="mt-2 max-w-lg text-white/80">{c.tagline}</p>
                  <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
                    <div className="flex flex-wrap gap-2">
                      {levels.map((l) => (
                        <span key={l.id} className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-sm ring-1 ring-white/15 backdrop-blur-md">
                          {l.name !== 'Course' && <b>{l.name}</b>}
                          <span className="inline-flex items-center gap-1 text-white/75"><Clock size={13} />{l.days} day{l.days > 1 ? 's' : ''}</span>
                          <span className="font-bold">{rand(l.price_cents)}</span>
                        </span>
                      ))}
                    </div>
                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-amber-brand text-white transition group-hover:scale-110" aria-hidden><ArrowUpRight size={20} /></span>
                  </div>
                  <span className="sr-only">See dates and details</span>
                </div>
              </Link>
            )
          })}
        </div>
      )}
      <section className="mt-20">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <Eyebrow>Share or print</Eyebrow>
            <h2 className="display mt-2 text-4xl text-navy-900 sm:text-5xl">Course posters</h2>
          </div>
          <p className="max-w-md text-sm text-slate-600">Tap a poster to see it full size and download it.</p>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-7">
          {allPosters.map((p) => <PosterCard key={p.src} poster={p} />)}
        </div>
      </section>
      <div className="mt-8 flex gap-3 rounded-2xl bg-white p-5 text-sm leading-relaxed text-slate-600 ring-1 ring-slate-200/70">
        <Info size={18} className="mt-0.5 shrink-0 text-navy-500" />
        <p>Advanced courses include the Basic days, and Basic graduates can join an Advanced course from Day 3. On the build courses you keep the drone you build, with its radio, batteries and charger. On-site company training by arrangement.
          Short courses are skills courses. They do not replace the SACAA Remote Pilot Certificate (RPC) and do not on their own authorise commercial drone operations.</p>
      </div>
      </div></div>
    </>
  )
}
