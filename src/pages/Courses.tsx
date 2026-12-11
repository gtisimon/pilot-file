import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase, type Tables } from '../lib/supabase'
import { rand } from '../lib/format'
import { Card, Loading, PageTitle } from '../components/ui'

type Course = Tables<'courses'> & { course_levels: Tables<'course_levels'>[] }

export default function Courses() {
  const [courses, setCourses] = useState<Course[] | null>(null)
  useEffect(() => {
    supabase.from('courses').select('*, course_levels(*)').eq('active', true).order('number')
      .then(({ data }) => setCourses((data ?? []) as Course[]))
  }, [])
  if (!courses) return <Loading />

  return (
    <>
      <PageTitle title="Drone short courses" sub="Practical, instructor-led training at Virginia Airport, Durban North. Prices are per person and include VAT." />
      <div className="grid gap-5 md:grid-cols-2">
        {courses.map((c) => (
          <Link key={c.id} to={`/courses/${c.slug}`}>
            <Card className="h-full transition hover:ring-navy-600">
              <p className="text-xs font-bold text-sky-600">0{c.number}</p>
              <h2 className="mt-1 text-xl font-bold text-navy-900">{c.title}</h2>
              <p className="mt-1 text-slate-600">{c.tagline}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {c.course_levels.filter((l) => l.active).sort((a, b) => a.sort - b.sort).map((l) => (
                  <span key={l.id} className="rounded-lg bg-navy-50 px-3 py-1.5 text-sm text-navy-800">
                    {l.name === 'Course' ? '' : <b>{l.name} · </b>}{l.days} day{l.days > 1 ? 's' : ''} · {rand(l.price_cents)}
                  </span>
                ))}
              </div>
            </Card>
          </Link>
        ))}
      </div>
      <p className="mt-8 text-sm text-slate-500">
        Advanced courses include the Basic days, and Basic graduates can join an Advanced course from Day 3. On-site company training by arrangement.
        Short courses are skills courses. They do not replace the SACAA Remote Pilot Certificate (RPC) and do not on their own authorise commercial drone operations.
      </p>
    </>
  )
}
