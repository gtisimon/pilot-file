import { useEffect, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase, type Tables } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { fmtDate } from '../lib/format'
import { Alert, Badge, Button, ButtonLink, Card, Empty, Field, Input, Loading, PageTitle, PageHero, Select, Textarea } from '../components/ui'
import ReportLink from '../components/ReportLink'

type Job = Tables<'jobs'> & { employer: { company_name: string; region: string | null; website: string | null; description: string | null } }

export default function Jobs() {
  const { profile } = useAuth()
  const [jobs, setJobs] = useState<Job[] | null>(null)
  const [q, setQ] = useState('')
  const [type, setType] = useState('')
  useEffect(() => {
    supabase.from('jobs').select('*, employer:employers(company_name, region, website, description)').eq('status', 'open').order('created_at', { ascending: false })
      .then(({ data }) => setJobs((data ?? []) as Job[]))
  }, [])
  if (!jobs) return <Loading />

  const shown = jobs.filter((j) =>
    (!type || j.job_type === type) &&
    (!q || `${j.title} ${j.location} ${j.employer.company_name} ${j.description}`.toLowerCase().includes(q.toLowerCase())))

  return (
    <>
      <PageHero eyebrow="Work for pilots" title="Drone jobs" sub="Work from approved South African employers. Free for pilots."
        action={<div className="flex flex-wrap gap-2">{profile?.role === 'employer' ? <ButtonLink to="/employer" variant="accent">Post a job</ButtonLink> : !profile ? <ButtonLink to="/signup" variant="accent">Hiring? Post jobs free</ButtonLink> : null}<ButtonLink to="/hire" variant="light">Request pilots or a job done</ButtonLink></div>} />
      <div className="mb-5 grid gap-3 sm:grid-cols-[1fr_200px]">
        <Input placeholder="Search title, place or company" value={q} onChange={(e) => setQ(e.target.value)} />
        <Select value={type} onChange={(e) => setType(e.target.value)}><option value="">All types</option>{['Full-time', 'Part-time', 'Contract', 'Once-off'].map((t) => <option key={t}>{t}</option>)}</Select>
      </div>
      {shown.length === 0 ? <Empty>No open jobs match right now. Switch on "Visible to employers" in your profile so employers can find you.</Empty> : (
        <div className="space-y-3">
          {shown.map((j) => (
            <Link key={j.id} to={`/jobs/${j.id}`}>
              <Card className="transition hover:ring-navy-600">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-lg font-bold text-navy-900">{j.title}</p>
                    <p className="text-sm text-slate-600">{j.employer.company_name} · {j.location}</p>
                  </div>
                  <Badge tone="blue">{j.job_type}</Badge>
                </div>
                <p className="mt-2 line-clamp-2 text-sm text-slate-700">{j.description}</p>
                <p className="mt-2 text-xs text-slate-500">Posted {fmtDate(j.created_at)}{j.closes_on && ` · Closes ${fmtDate(j.closes_on)}`}{j.pay && ` · ${j.pay}`}</p>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </>
  )
}

export function JobDetail() {
  const { id } = useParams()
  const { session, profile } = useAuth()
  const [job, setJob] = useState<Job | null | undefined>()
  const [applied, setApplied] = useState<Tables<'applications'> | null>(null)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  useEffect(() => {
    supabase.from('jobs').select('*, employer:employers(company_name, region, website, description)').eq('id', id!).maybeSingle().then(({ data }) => setJob(data as Job | null))
    if (session) supabase.from('applications').select('*').eq('job_id', id!).eq('pilot_id', session.user.id).maybeSingle().then(({ data }) => setApplied(data))
  }, [id, session])

  async function apply(e: FormEvent) {
    e.preventDefault()
    setBusy(true); setErr('')
    const { data, error } = await supabase.from('applications').insert({ job_id: id!, cover_note: note }).select().single()
    setBusy(false)
    if (error) setErr(error.message)
    else setApplied(data)
  }

  if (job === undefined) return <Loading />
  if (!job) return <Empty>This job is closed or no longer listed. <Link to="/jobs" className="text-navy-600 underline">See open jobs</Link></Empty>

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <div>
        <Link to="/jobs" className="text-sm text-navy-600">← All jobs</Link>
        <PageTitle title={job.title} sub={`${job.employer.company_name} · ${job.location}`} />
        <Card className="space-y-4 text-sm text-slate-700">
          <div className="flex flex-wrap gap-2"><Badge tone="blue">{job.job_type}</Badge>{job.pay && <Badge>{job.pay}</Badge>}{job.closes_on && <Badge tone="amber">Closes {fmtDate(job.closes_on)}</Badge>}</div>
          <p className="whitespace-pre-line">{job.description}</p>
          {job.requirements && <><h2 className="font-bold text-navy-900">Requirements</h2><p className="whitespace-pre-line">{job.requirements}</p></>}
          <h2 className="font-bold text-navy-900">About {job.employer.company_name}</h2>
          <p className="whitespace-pre-line">{job.employer.description}</p>
          {job.employer.website && <a href={job.employer.website} target="_blank" rel="noreferrer" className="text-navy-600 underline">{job.employer.website}</a>}
        </Card>
        <ReportLink what="job" />
      </div>
      <aside className="lg:pt-14">
        <Card className="space-y-3">
          <h2 className="font-bold text-navy-900">Apply</h2>
          {!session ? (
            <><p className="text-sm text-slate-600">Create a free pilot account to apply. Your profile and logged hours go with your application.</p><ButtonLink to={`/signup`}>Join free</ButtonLink> <ButtonLink to={`/login?next=/jobs/${id}`} variant="secondary">Sign in</ButtonLink></>
          ) : profile?.role === 'employer' ? (
            <p className="text-sm text-slate-600">You're signed in as an employer.</p>
          ) : applied ? (
            <Alert kind="success">You applied on {fmtDate(applied.created_at)}. Status: <b>{applied.status}</b>.</Alert>
          ) : (
            <form onSubmit={apply} className="space-y-3">
              <Field label="Short note to the employer"><Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Why you're a good fit, your availability…" /></Field>
              <p className="text-xs text-slate-500">The employer will see your name, contact details, pilot profile and logbook totals.</p>
              {err && <Alert kind="error">{err}</Alert>}
              <Button type="submit" busy={busy} className="w-full">Send application</Button>
              {!profile?.rpc_number && <p className="text-xs text-amber-700">Tip: add your RPC number and ratings to your <Link to="/account" className="underline">profile</Link> first.</p>}
            </form>
          )}
        </Card>
      </aside>
    </div>
  )
}

