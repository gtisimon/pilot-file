import { useEffect, useState } from 'react'
import { useAuth } from '../lib/auth'
import { supabase } from '../lib/supabase'
import { ButtonLink, Empty, Loading, PageHero } from '../components/ui'
import { PilotDirectory } from '../components/PilotDirectory'

/** Pilot directory. Pilots only agreed to be seen by approved employers, so nobody else gets the list (row level security enforces it too). */
export default function Pilots() {
  const { profile } = useAuth()
  const [allowed, setAllowed] = useState<boolean | null>(profile?.role === 'admin' ? true : null)
  useEffect(() => {
    if (!profile || profile.role === 'admin') return
    supabase.from('employers').select('approved').eq('owner_id', profile.id).maybeSingle().then(({ data }) => setAllowed(!!data?.approved))
  }, [profile])

  return (
    <>
      <PageHero eyebrow="For employers" title="Find a pilot" sub="Pick the kind of work and see who is available, with their ratings and logged hours."
        action={<ButtonLink to="/hire" variant="light">Ask us to find one</ButtonLink>} />
      {allowed === null ? <Loading /> : allowed ? <PilotDirectory /> : (
        <Empty>Pilot profiles are open to approved employers only.<span className="mt-4 flex justify-center"><ButtonLink to="/employer">Go to employer page</ButtonLink></span></Empty>
      )}
    </>
  )
}
