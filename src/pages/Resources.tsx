import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase, type Tables } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { Markdown } from '../components/Markdown'
import { Badge, Button, Card, Empty, Loading, PageTitle } from '../components/ui'

type R = Tables<'resources'> & { course: { title: string } | null }

export default function Resources() {
  const { session } = useAuth()
  const [items, setItems] = useState<R[] | null>(null)
  useEffect(() => {
    supabase.from('resources').select('*, course:courses(title)').eq('published', true).order('sort')
      .then(({ data }) => setItems((data ?? []) as R[]))
  }, [session])
  if (!items) return <Loading />

  const groups = new Map<string, R[]>()
  for (const r of items) {
    const g = r.course ? `Course notes: ${r.course.title}` : r.category
    groups.set(g, [...(groups.get(g) ?? []), r])
  }

  return (
    <>
      <PageTitle title="Free pilot resources" sub="Checklists, guides and the rules in plain language. Students also see their course notes here." />
      {!session && <p className="mb-6 text-sm text-slate-600">Booked a course? <Link to="/login?next=/resources" className="font-semibold text-navy-600">Sign in</Link> with your booking email to see your course notes.</p>}
      {items.length === 0 ? <Empty>No resources yet.</Empty> : (
        <div className="space-y-8">
          {[...groups.entries()].map(([g, rs]) => (
            <section key={g}>
              <h2 className="mb-3 text-lg font-bold text-navy-900">{g}</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {rs.map((r) => (
                  <Link key={r.id} to={`/resources/${r.id}`}>
                    <Card className="h-full transition hover:ring-navy-600">
                      <p className="font-semibold text-navy-900">{r.title}</p>
                      <p className="mt-1 text-sm text-slate-600">{r.summary}</p>
                      {r.file_path && <div className="mt-2"><Badge tone="blue">Download</Badge></div>}
                    </Card>
                  </Link>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </>
  )
}

export function ResourceView() {
  const { id } = useParams()
  const [r, setR] = useState<Tables<'resources'> | null | undefined>()
  const [busy, setBusy] = useState(false)
  useEffect(() => { supabase.from('resources').select('*').eq('id', id!).maybeSingle().then(({ data }) => setR(data)) }, [id])
  if (r === undefined) return <Loading />
  if (!r) return <Empty>This resource isn't available to you. If it's course notes, sign in with the email you booked with.</Empty>

  async function download() {
    setBusy(true)
    const { data, error } = await supabase.storage.from('resources').createSignedUrl(r!.file_path!, 300)
    setBusy(false)
    if (data) window.open(data.signedUrl, '_blank')
    else alertError(error?.message)
  }

  return (
    <div className="mx-auto max-w-3xl">
      <Link to="/resources" className="text-sm text-navy-600">← Resources</Link>
      <PageTitle title={r.title} sub={r.summary} />
      <Card>
        {r.body && <Markdown source={r.body} />}
        {r.file_path && <Button className="mt-4" busy={busy} onClick={download}>Download file</Button>}
      </Card>
    </div>
  )
}

function alertError(msg?: string) {
  window.alert(msg ?? 'Could not open the file.')
}
