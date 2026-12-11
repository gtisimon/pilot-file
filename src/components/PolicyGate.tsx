import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { supabase } from '../lib/supabase'
import { PRIVACY_VERSION, TERMS_VERSION } from '../lib/policies'
import { Alert, Button } from './ui'

/** Blocks the signed-in app until the user has accepted the current terms of use and privacy policy. */
export default function PolicyGate() {
  const { profile, refreshProfile, signOut } = useAuth()
  const [terms, setTerms] = useState(false)
  const [privacy, setPrivacy] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  if (!profile) return null
  const needTerms = profile.terms_version !== TERMS_VERSION
  const needPrivacy = profile.privacy_version !== PRIVACY_VERSION
  if (!needTerms && !needPrivacy) return null
  const updated = !!profile.terms_version || !!profile.privacy_version

  async function accept() {
    setBusy(true); setErr('')
    const now = new Date().toISOString()
    const { error } = await supabase.from('profiles').update({
      terms_version: TERMS_VERSION, terms_accepted_at: now, privacy_version: PRIVACY_VERSION, privacy_accepted_at: now,
    }).eq('id', profile!.id)
    setBusy(false)
    if (error) return setErr(error.message)
    await refreshProfile()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-900/70 p-4" role="dialog" aria-modal="true" aria-labelledby="policy-title">
      <div className="w-full max-w-lg space-y-4 rounded-2xl bg-white p-6 shadow-xl">
        <h2 id="policy-title" className="text-xl font-bold text-navy-900">{updated ? 'Our policies have been updated' : 'Before you continue'}</h2>
        <p className="text-sm text-slate-600">To use Pilot File you need to accept our terms of use and our privacy policy, which explains how we handle your personal information under the Protection of Personal Information Act (POPIA).</p>
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" className="mt-0.5 h-4 w-4" checked={terms} onChange={(e) => setTerms(e.target.checked)} />
          <span>I have read and accept the <Link to="/terms-of-use" target="_blank" className="font-semibold text-navy-600 underline">Terms of Use</Link>.</span>
        </label>
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" className="mt-0.5 h-4 w-4" checked={privacy} onChange={(e) => setPrivacy(e.target.checked)} />
          <span>I have read the <Link to="/privacy" target="_blank" className="font-semibold text-navy-600 underline">Privacy Policy (POPIA)</Link> and consent to Pilot File processing my personal information as it describes.</span>
        </label>
        {err && <Alert kind="error">{err}</Alert>}
        <div className="flex flex-wrap justify-between gap-2">
          <Button variant="ghost" onClick={() => signOut()}>Sign out</Button>
          <Button disabled={!terms || !privacy} busy={busy} onClick={accept}>Accept and continue</Button>
        </div>
      </div>
    </div>
  )
}
