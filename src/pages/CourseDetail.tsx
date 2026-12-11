import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase, type Tables, type Views } from '../lib/supabase'
import { fmtRange, rand } from '../lib/format'
import { Badge, ButtonLink, Card, Empty, Loading } from '../components/ui'

type Course = Tables<'courses'> & { course_levels: Tables<'course_levels'>[] }

const List = ({ title, items }: { title: string; items: string[] }) =>
  items.length ? (
    <div>
      <h3 className="mb-2 font-bold text-navy-900">{title}</h3>
      <ul className="space-y-1.5 text-sm text-slate-700">
        {items.map((i) => <li key={i} className="flex gap-2"><span className="text-sky-500">●</span><span>{i}</span></li>)}
      </ul>
    </div>
  ) : null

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

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
      <div className="space-y-6">
        <div>
          <Link to="/courses" className="text-sm text-navy-600">← All courses</Link>
          <h1 className="mt-2 text-3xl font-extrabold text-navy-900">{course.title}</h1>
          <p className="mt-1 text-lg text-slate-600">{course.tagline}</p>
          <p className="mt-4 text-slate-700">{course.summary}</p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {levels.map((l) => (
            <Card key={l.id}>
              <p className="text-sm font-semibold text-slate-500">{l.name === 'Course' ? 'Course' : l.name}</p>
              <p className="text-2xl font-extrabold text-navy-900">{rand(l.price_cents)}</p>
              <p className="text-sm text-slate-600">{l.days} day{l.days > 1 ? 's' : ''} · {l.format}</p>
            </Card>
          ))}
        </div>

        <Card className="space-y-6">
          <List title="What you will be able to do" items={course.outcomes} />
          {levels.filter((l) => l.extra_outcomes.length).map((l) => (
            <List key={l.id} title={`${l.name} adds`} items={l.extra_outcomes} />
          ))}
          <List title="Who it is for" items={course.audience} />
          <List title="Entry requirements" items={course.requirements} />
          <List title="What is included" items={course.included} />
          <List title="What to bring" items={course.bring} />
          {syllabusUrl && <a href={syllabusUrl} target="_blank" rel="noreferrer" className="inline-block text-sm font-semibold text-navy-600 underline">Download the full syllabus (PDF)</a>}
        </Card>
      </div>

      <aside className="lg:sticky lg:top-24 lg:self-start">
        <Card>
          <h2 className="text-lg font-bold text-navy-900">Choose a date</h2>
          {sessions.length === 0 ? (
            <p className="mt-3 text-sm text-slate-600">No dates are open right now. Email us and we will let you know when the next one is set.</p>
          ) : (
            <ul className="mt-3 divide-y divide-slate-100">
              {sessions.map((s) => {
                const full = (s.seats_left ?? 0) <= 0 || s.status !== 'scheduled'
                return (
                  <li key={s.id!} className="flex items-center justify-between gap-3 py-3">
                    <div>
                      <p className="font-semibold">{fmtRange(s.start_date!, s.end_date!)}</p>
                      <p className="text-xs text-slate-500">{s.level_name === 'Course' ? '' : s.level_name + ' · '}{rand(s.price_cents)} · {s.venue}</p>
                      <div className="mt-1">{full ? <Badge tone="red">Full</Badge> : <Badge tone={(s.seats_left ?? 0) <= 3 ? 'amber' : 'green'}>{s.seats_left} seats left</Badge>}</div>
                    </div>
                    {!full && <ButtonLink to={`/book/${s.id}`} className="shrink-0">Book</ButtonLink>}
                  </li>
                )
              })}
            </ul>
          )}
        </Card>
      </aside>
    </div>
  )
}
