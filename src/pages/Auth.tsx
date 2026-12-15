import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { SITE_URL, supabase } from '../lib/supabase'
import { Alert, Button, Field, Input, cx } from '../components/ui'
import { Logo } from '../components/Layout'
import { PRIVACY_VERSION, TERMS_VERSION } from '../lib/policies'

const redirect = (path: string) => `${window.location.origin.startsWith('http') ? window.location.origin : SITE_URL}${path}`

function Shell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto grid max-w-5xl overflow-hidden rounded-3xl border border-slate-200/70 bg-white shadow-lift lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-navy-950 p-10 text-white lg:block">
        <img src="/img/pilot-flying.webp" alt="" className="absolute inset-0 h-full w-full object-cover opacity-60" />
        <div className="absolute inset-0 bg-gradient-to-t from-navy-950 via-navy-950/60 to-navy-950/30" />
        <div className="relative flex h-full flex-col justify-between">
          <Logo light />
          <div>
            <p className="display text-5xl">Your flying,<br /><span className="text-amber-brand">on file.</span></p>
            <ul className="mt-6 space-y-2.5 text-sm text-navy-100">
              {['Free SACAA Part 101 logbook that works offline', 'Book courses and keep your certificates', 'Apply for drone jobs and quote on drone projects'].map((t) => (
                <li key={t} className="flex gap-2.5"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-brand" />{t}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
      <div className="space-y-5 p-6 sm:p-10">
        <div className="lg:hidden"><Logo /></div>
        <h1 className="display text-4xl text-navy-900">{title}</h1>
        {children}
      </div>
    </div>
  )
}

export function Login() {
  const [params] = useSearchParams()
  const next = params.get('next') || '/account'
  const nav = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ kind: 'error' | 'success'; text: string } | null>(null)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true); setMsg(null)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    setBusy(false)
    if (error) return setMsg({ kind: 'error', text: error.message === 'Invalid login credentials' ? 'That email and password don\'t match.' : error.message })
    nav(next)
  }
  async function magic() {
    if (!email) return setMsg({ kind: 'error', text: 'Type your email first.' })
    setBusy(true)
    const { error } = await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: false, emailRedirectTo: redirect(next) } })
    setBusy(false)
    setMsg(error ? { kind: 'error', text: error.message } : { kind: 'success', text: `We've emailed a sign-in link to ${email}.` })
  }
  async function forgot() {
    if (!email) return setMsg({ kind: 'error', text: 'Type your email first.' })
    setBusy(true)
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: redirect('/reset-password') })
    setBusy(false)
    setMsg(error ? { kind: 'error', text: error.message } : { kind: 'success', text: `If ${email} has an account, a reset link is on its way.` })
  }

  return (
    <Shell title="Sign in">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Email"><Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></Field>
        <Field label="Password"><Input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" /></Field>
        {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
        <Button type="submit" busy={busy} className="w-full">Sign in</Button>
      </form>
      <div className="flex justify-between text-sm">
        <button className="text-navy-600" onClick={magic}>Email me a sign-in link</button>
        <button className="text-navy-600" onClick={forgot}>Forgot password?</button>
      </div>
      <p className="text-center text-sm text-slate-600">New here? <Link to="/signup" className="font-semibold text-navy-600">Create a free account</Link></p>
    </Shell>
  )
}

export function Signup() {
  const [form, setForm] = useState({ full_name: '', email: '', password: '', role: 'pilot' as 'pilot' | 'employer' })
  const [terms, setTerms] = useState(false)
  const [privacy, setPrivacy] = useState(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ kind: 'error' | 'success'; text: string } | null>(null)
  const nav = useNavigate()

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!terms || !privacy) return setMsg({ kind: 'error', text: 'Please accept the terms of use and the privacy policy.' })
    setBusy(true); setMsg(null)
    const { data, error } = await supabase.auth.signUp({
      email: form.email,
      password: form.password,
      options: { data: { full_name: form.full_name, role: form.role, terms_version: TERMS_VERSION, privacy_version: PRIVACY_VERSION }, emailRedirectTo: redirect(form.role === 'employer' ? '/employer' : '/account') },
    })
    setBusy(false)
    if (error) return setMsg({ kind: 'error', text: error.message })
    if (data.session) return nav(form.role === 'employer' ? '/employer' : '/account')
    setMsg({ kind: 'success', text: `Check ${form.email} for a link to confirm your account.` })
  }

  return (
    <Shell title="Create your free account">
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-2 gap-2">
          {([['pilot', 'I\'m a pilot or student'], ['employer', 'I\'m hiring pilots']] as const).map(([v, t]) => (
            <button type="button" key={v} onClick={() => setForm({ ...form, role: v })}
              className={cx('rounded-xl p-3 text-sm font-semibold ring-1', form.role === v ? 'bg-navy-900 text-white ring-navy-900' : 'ring-slate-300')}>{t}</button>
          ))}
        </div>
        <Field label="Full name"><Input required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} autoComplete="name" /></Field>
        <Field label="Email" hint="Use the email you booked with to see your bookings and course notes."><Input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} autoComplete="email" /></Field>
        <Field label="Password" hint="At least 8 characters."><Input type="password" required minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} autoComplete="new-password" /></Field>
        <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-0.5" checked={terms} onChange={(e) => setTerms(e.target.checked)} />
          <span>I accept the <Link to="/terms-of-use" target="_blank" className="font-semibold text-navy-600 underline">Terms of Use</Link>.</span></label>
        <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-0.5" checked={privacy} onChange={(e) => setPrivacy(e.target.checked)} />
          <span>I have read the <Link to="/privacy" target="_blank" className="font-semibold text-navy-600 underline">Privacy Policy (POPIA)</Link> and consent to my personal information being processed as it describes.</span></label>
        {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
        <Button type="submit" busy={busy} className="w-full">Create account</Button>
      </form>
      <p className="text-center text-sm text-slate-600">Already have an account? <Link to="/login" className="font-semibold text-navy-600">Sign in</Link></p>
    </Shell>
  )
}

export function ResetPassword() {
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ kind: 'error' | 'success'; text: string } | null>(null)
  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    const { error } = await supabase.auth.updateUser({ password })
    setBusy(false)
    setMsg(error ? { kind: 'error', text: error.message } : { kind: 'success', text: 'Password updated. You are signed in.' })
  }
  return (
    <Shell title="Set a new password">
      <form onSubmit={submit} className="space-y-4">
        <Field label="New password"><Input type="password" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" /></Field>
        {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
        <Button type="submit" busy={busy} className="w-full">Save password</Button>
      </form>
    </Shell>
  )
}
