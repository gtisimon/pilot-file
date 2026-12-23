import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { Alert, Button, Card, Field, Input } from './ui'

/** Apple and Google require that people can delete their account from inside the app. */
export default function DeleteAccount() {
  const { profile } = useAuth()
  const nav = useNavigate()
  const [open, setOpen] = useState(false)
  const [typed, setTyped] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  if (profile?.role === 'admin') return null

  async function remove() {
    setBusy(true); setErr('')
    const uid = profile!.id
    const { error } = await supabase.functions.invoke('delete-account', { body: { confirm: 'DELETE' } })
    if (error) {
      setBusy(false)
      return setErr('We could not delete your account. Check your connection and try again, or contact us.')
    }
    for (const k of [`pf.logbook.${uid}`, `pf.logbook.queue.${uid}`]) localStorage.removeItem(k)
    await supabase.auth.signOut({ scope: 'local' })
    nav('/')
  }

  return (
    <Card className="mt-6">
      <h2 className="font-bold text-navy-900">Delete my account</h2>
      <p className="mt-1 max-w-2xl text-sm text-slate-600">
        This permanently deletes your profile, logbook, uploaded documents, applications and posts. Booking and payment records are kept for 5 years, as tax law requires.
        SACAA requires you to keep your logbook for at least 60 months after your licence lapses, so print or export it first.
      </p>
      {!open ? <Button variant="ghost" className="mt-3 text-red-600" onClick={() => setOpen(true)}>Delete my account</Button> : (
        <div className="mt-4 max-w-sm space-y-3">
          <Field label="Type DELETE to confirm"><Input value={typed} onChange={(e) => setTyped(e.target.value)} autoCapitalize="characters" autoComplete="off" /></Field>
          {err && <Alert kind="error">{err}</Alert>}
          <div className="flex gap-2">
            <Button variant="danger" busy={busy} disabled={typed.trim().toUpperCase() !== 'DELETE'} onClick={remove}>Delete for good</Button>
            <Button variant="ghost" onClick={() => { setOpen(false); setTyped('') }}>Cancel</Button>
          </div>
        </div>
      )}
    </Card>
  )
}
