// MOCK-UP ONLY: layout options for the Courses page (Simon to pick). Not for release.
import { Link } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, Box, Clock, MapPin, Users, Award } from 'lucide-react'
import { rand } from '../lib/format'
import { allPosters, courseImage, courseImagePos } from '../lib/courseArt'
import { PosterCard } from '../components/Posters'
import { Eyebrow } from '../components/ui'

type Level = { id: string; name: string; days: number; price_cents: number; sort: number; active: boolean }
export type MockCourse = { id: string; slug: string; number: number; title: string; tagline: string; course_levels: Level[] }

const lv = (c: MockCourse) => c.course_levels.filter((l) => l.active).sort((a, b) => a.sort - b.sort)
const from = (c: MockCourse) => Math.min(...lv(c).map((l) => l.price_cents))

function Wide({ children, max = 'max-w-[1360px]' }: { children: React.ReactNode; max?: string }) {
  return <div className="bleed"><div className={`mx-auto ${max} px-6 lg:px-10`}>{children}</div></div>
}

function Photo({ c, className = '' }: { c: MockCourse; className?: string }) {
  const img = courseImage[c.slug]
  return img
    ? <img src={img} alt="" style={{ objectPosition: courseImagePos[c.slug] ?? '50% 30%' }} className={`absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-[1.04] ${className}`} />
    : <><div className="absolute inset-0 bg-navy-900 bg-contours" /><Box className="absolute right-10 top-1/2 h-32 w-32 -translate-y-1/2 text-amber-brand/80" strokeWidth={1.2} /></>
}

function Levels({ c, light }: { c: MockCourse; light?: boolean }) {
  return (
    <div className="flex flex-wrap gap-2">
      {lv(c).map((l) => (
        <span key={l.id} className={`inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm ${light ? 'bg-white/10 text-white ring-1 ring-white/15 backdrop-blur-md' : 'bg-navy-50 text-navy-800'}`}>
          {l.name !== 'Course' && <b>{l.name}</b>}
          <span className={`inline-flex items-center gap-1 ${light ? 'text-white/75' : 'text-navy-600'}`}><Clock size={13} />{l.days} day{l.days > 1 ? 's' : ''}</span>
          <span className="font-bold">{rand(l.price_cents)}</span>
        </span>
      ))}
    </div>
  )
}

/* Full-width photo band at the top of the page (Zipline-style) */
function PhotoHero({ tall }: { tall?: boolean }) {
  return (
    <section className={`bleed -mt-8 overflow-hidden bg-navy-950 text-white ${tall ? 'h-[620px]' : 'h-[500px]'}`}>
      <img src="/img/durban-harbour-aerial.webp" alt="" className="absolute inset-0 h-full w-full object-cover object-[50%_40%]" />
      <div className="absolute inset-0 bg-gradient-to-r from-navy-950/90 via-navy-950/55 to-navy-950/10" />
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-navy-950/80 to-transparent" />
      <div className="relative mx-auto flex h-full max-w-[1360px] flex-col justify-end px-6 pb-14 lg:px-10">
        <Eyebrow light>Virginia Airport, Durban North</Eyebrow>
        <h1 className="display mt-4 max-w-4xl text-6xl sm:text-8xl">Drone short <span className="text-amber-brand">courses</span></h1>
        <p className="mt-5 max-w-xl text-lg leading-relaxed text-white/80">Practical, instructor-led training from a working commercial operator. Small classes, real aircraft.</p>
        <div className="mt-8 flex flex-wrap gap-x-8 gap-y-3 text-sm font-semibold text-white/85">
          <span className="inline-flex items-center gap-2"><Award size={17} className="text-[#EC9566]" />5 courses, Basic and Advanced</span>
          <span className="inline-flex items-center gap-2"><Users size={17} className="text-[#EC9566]" />Small classes</span>
          <span className="inline-flex items-center gap-2"><MapPin size={17} className="text-[#EC9566]" />Classroom and airfield in Durban</span>
        </div>
      </div>
    </section>
  )
}

function Footer({ max }: { max?: string }) {
  return (
    <Wide max={max}>
      <section className="mt-24">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div><Eyebrow>Share or print</Eyebrow><h2 className="display mt-2 text-5xl text-navy-900">Course posters</h2></div>
          <p className="max-w-md text-sm text-slate-600">Tap a poster to see it full size and download it.</p>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-7">
          {allPosters.map((p) => <PosterCard key={p.src} poster={p} />)}
        </div>
      </section>
    </Wide>
  )
}

/* Option A: same cards, wider column, taller photos */
function OptionA({ courses }: { courses: MockCourse[] }) {
  return (
    <>
      <PhotoHero />
      <Wide>
        <div className="mt-14 grid gap-6 md:grid-cols-2">
          {courses.map((c, i) => (
            <Link key={c.id} to={`/courses/${c.slug}`} className={`group flex flex-col overflow-hidden rounded-3xl border border-slate-200/70 bg-white shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-lift ${i === 0 ? 'md:col-span-2 md:flex-row' : ''}`}>
              <div className={`relative overflow-hidden bg-navy-900 ${i === 0 ? 'h-72 md:h-[440px] md:w-[58%]' : 'h-80'}`}>
                <Photo c={c} />
                <div className="absolute inset-0 bg-gradient-to-t from-navy-950/85 via-navy-950/20 to-transparent" />
                <span className="display absolute bottom-4 left-6 text-8xl text-white/90">0{c.number}</span>
                <span className="absolute right-5 top-5 rounded-full bg-white/90 px-3 py-1 text-xs font-extrabold text-navy-900">From {rand(from(c))}</span>
              </div>
              <div className={`flex flex-1 flex-col p-7 ${i === 0 ? 'md:justify-center md:p-12' : ''}`}>
                <h2 className={`font-extrabold tracking-tight text-navy-900 ${i === 0 ? 'text-4xl' : 'text-2xl'}`}>{c.title}</h2>
                <p className="mt-2 text-lg text-slate-600">{c.tagline}</p>
                <div className="mt-6"><Levels c={c} /></div>
                <span className={`inline-flex items-center gap-1.5 pt-7 text-sm font-bold text-navy-900 ${i === 0 ? '' : 'mt-auto'}`}>See dates and details <ArrowUpRight size={16} /></span>
              </div>
            </Link>
          ))}
        </div>
      </Wide>
      <Footer />
    </>
  )
}

/* Option B: Zipline-style alternating rows, big photos and big type */
function OptionB({ courses }: { courses: MockCourse[] }) {
  return (
    <>
      <PhotoHero tall />
      <Wide max="max-w-[1440px]">
        <div className="mt-20 flex items-end justify-between gap-6 border-b border-slate-200 pb-8">
          <h2 className="display text-6xl text-navy-900">Choose your course</h2>
          <p className="hidden max-w-sm text-slate-600 md:block">Start with Drone Intro, or go straight to a specialist course. Each specialist course runs at Basic and Advanced level.</p>
        </div>
        <div className="divide-y divide-slate-200">
          {courses.map((c, i) => (
            <Link key={c.id} to={`/courses/${c.slug}`} className="group grid items-center gap-10 py-14 lg:grid-cols-12 lg:gap-16">
              <div className={`relative h-[360px] overflow-hidden rounded-[2rem] bg-navy-900 lg:col-span-7 lg:h-[500px] ${i % 2 ? 'lg:order-2' : ''}`}>
                <Photo c={c} />
                <div className="absolute inset-0 bg-gradient-to-t from-navy-950/40 to-transparent" />
              </div>
              <div className="lg:col-span-5">
                <span className="display text-8xl text-amber-brand">0{c.number}</span>
                <h3 className="display mt-3 text-5xl text-navy-900 lg:text-6xl">{c.title.replace(' Course', '')}</h3>
                <p className="mt-4 text-xl leading-relaxed text-slate-600">{c.tagline}</p>
                <div className="mt-7"><Levels c={c} /></div>
                <span className="mt-9 inline-flex items-center gap-2 rounded-full bg-amber-brand px-6 py-3.5 text-sm font-bold text-white transition group-hover:bg-[#8A360B]">
                  See dates and details <ArrowRight size={16} className="transition group-hover:translate-x-1" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </Wide>
      <Footer max="max-w-[1440px]" />
    </>
  )
}

/* Option C: big photo tiles with the text on the photo */
function OptionC({ courses }: { courses: MockCourse[] }) {
  const Tile = ({ c, big }: { c: MockCourse; big?: boolean }) => (
    <Link to={`/courses/${c.slug}`} className={`group relative block overflow-hidden rounded-[1.75rem] bg-navy-900 ${big ? 'h-[600px]' : 'h-[480px]'}`}>
      <Photo c={c} />
      <div className="absolute inset-0 bg-gradient-to-t from-navy-950 via-navy-950/45 to-navy-950/0" />
      <span className="absolute right-5 top-5 rounded-full bg-white/90 px-3 py-1 text-xs font-extrabold text-navy-900">From {rand(from(c))}</span>
      <div className="absolute inset-x-0 bottom-0 p-8 text-white">
        <span className="display text-6xl text-[#EC9566]">0{c.number}</span>
        <h3 className={`display mt-2 ${big ? 'text-6xl' : 'text-4xl'}`}>{c.title.replace(' Course', '')}</h3>
        <p className="mt-2 max-w-lg text-white/80">{c.tagline}</p>
        <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
          <Levels c={c} light />
          <span className="grid h-12 w-12 place-items-center rounded-full bg-amber-brand text-white transition group-hover:scale-110"><ArrowUpRight size={20} /></span>
        </div>
      </div>
    </Link>
  )
  return (
    <>
      <PhotoHero />
      <Wide max="max-w-[1520px]">
        <div className="mt-10 grid gap-5 lg:grid-cols-3">
          <div className="lg:col-span-2"><Tile c={courses[0]} big /></div>
          <Tile c={courses[1]} big />
          {courses.slice(2).map((c) => <Tile key={c.id} c={c} />)}
        </div>
      </Wide>
      <Footer max="max-w-[1520px]" />
    </>
  )
}

export function CourseMock({ v, courses }: { v: string; courses: MockCourse[] }) {
  const w = v === 'b' ? 1440 : v === 'c' ? 1520 : 1360
  // Header and footer widen to match the page in the mock
  const css = <style>{`header .max-w-6xl, footer .max-w-6xl { max-width: ${w}px; padding-left: 2.5rem; padding-right: 2.5rem; }`}</style>
  if (v === 'b') return <>{css}<OptionB courses={courses} /></>
  if (v === 'c') return <>{css}<OptionC courses={courses} /></>
  return <>{css}<OptionA courses={courses} /></>
}
