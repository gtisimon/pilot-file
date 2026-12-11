import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useFeature } from '../lib/settings'
import { useAuth } from '../lib/auth'
import { CONTACT_EMAIL, CONTACT_PHONE } from '../lib/supabase'
import { cx } from './ui'
import PolicyGate from './PolicyGate'

const navCls = ({ isActive }: { isActive: boolean }) =>
  cx('rounded-lg px-3 py-2 text-sm font-medium', isActive ? 'bg-white/15 text-white' : 'text-navy-100 hover:text-white')

export function Logo({ light }: { light?: boolean }) {
  return (
    <span className="flex items-center gap-2">
      <img src="/favicon.svg" alt="" className="h-8 w-8" />
      <span className={cx('text-lg font-extrabold tracking-tight', light ? 'text-white' : 'text-navy-900')}>Pilot File</span>
    </span>
  )
}

export default function Layout() {
  const { session, profile, signOut } = useAuth()
  const market = useFeature('marketplace_enabled')
  const [open, setOpen] = useState(false)
  const nav = useNavigate()

  const links = (
    <>
      <NavLink to="/courses" className={navCls} onClick={() => setOpen(false)}>Courses</NavLink>
      <NavLink to="/logbook" className={navCls} onClick={() => setOpen(false)}>Logbook</NavLink>
      <NavLink to="/jobs" className={navCls} onClick={() => setOpen(false)}>Jobs</NavLink>
      <NavLink to="/gigs" className={navCls} onClick={() => setOpen(false)}>Gigs</NavLink>
      {(market || profile?.role === 'admin') && <NavLink to="/market" className={navCls} onClick={() => setOpen(false)}>Buy &amp; sell{!market && <span className="ml-1 rounded bg-amber-300 px-1 text-[10px] font-bold text-navy-900">PREVIEW</span>}</NavLink>}
      <NavLink to="/resources" className={navCls} onClick={() => setOpen(false)}>Resources</NavLink>
      {profile?.role === 'employer' && <NavLink to="/employer" className={navCls} onClick={() => setOpen(false)}>Employer</NavLink>}
      {profile?.role === 'admin' && <NavLink to="/admin" className={navCls} onClick={() => setOpen(false)}>Admin</NavLink>}
    </>
  )

  return (
    <div className="flex min-h-screen flex-col">
      <PolicyGate />
      <header className="sticky top-0 z-30 bg-navy-900 pt-[env(safe-area-inset-top)] text-white shadow">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Link to="/" onClick={() => setOpen(false)}><Logo light /></Link>
          <nav className="hidden items-center gap-1 md:flex">{links}</nav>
          <div className="hidden items-center gap-2 md:flex">
            {session ? (
              <>
                <NavLink to="/account" className={navCls}>My account</NavLink>
                <button className="text-sm text-navy-100 hover:text-white" onClick={async () => { await signOut(); nav('/') }}>Sign out</button>
              </>
            ) : (
              <>
                <NavLink to="/login" className={navCls}>Sign in</NavLink>
                <Link to="/signup" className="rounded-lg bg-sky-brand px-3 py-2 text-sm font-semibold text-navy-900 hover:bg-sky-300">Join free</Link>
              </>
            )}
          </div>
          <button className="md:hidden" aria-label="Menu" onClick={() => setOpen(!open)}>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d={open ? 'M6 6l12 12M18 6L6 18' : 'M4 7h16M4 12h16M4 17h16'} /></svg>
          </button>
        </div>
        {open && (
          <nav className="flex flex-col gap-1 border-t border-white/10 px-4 pb-4 pt-2 md:hidden">
            {links}
            {session ? (
              <>
                <NavLink to="/account" className={navCls} onClick={() => setOpen(false)}>My account</NavLink>
                <button className="px-3 py-2 text-left text-sm text-navy-100" onClick={async () => { setOpen(false); await signOut(); nav('/') }}>Sign out</button>
              </>
            ) : (
              <>
                <NavLink to="/login" className={navCls} onClick={() => setOpen(false)}>Sign in</NavLink>
                <NavLink to="/signup" className={navCls} onClick={() => setOpen(false)}>Join free</NavLink>
              </>
            )}
          </nav>
        )}
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <Outlet />
      </main>

      <footer className="bg-navy-900 text-navy-100">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-10 text-sm sm:grid-cols-3">
          <div>
            <Logo light />
            <p className="mt-3">Drone training, a free logbook and drone jobs. Courses at Virginia Airport, Durban North.</p>
          </div>
          <div className="space-y-1">
            <p className="font-semibold text-white">Contact</p>
            <p><a href={`mailto:${CONTACT_EMAIL}`} className="hover:text-white">{CONTACT_EMAIL}</a></p>
            <p><a href={`tel:${CONTACT_PHONE.replace(/\s/g, '')}`} className="hover:text-white">{CONTACT_PHONE}</a></p>
            <p>Training by Focus Air, SACAA/1174/ATO</p>
          </div>
          <div className="space-y-1">
            <p className="font-semibold text-white">Policies</p>
            <p><Link to="/terms-of-use" className="hover:text-white">Terms of use</Link></p>
            <p><Link to="/terms" className="hover:text-white">Booking terms and refunds</Link></p>
            <p><Link to="/privacy" className="hover:text-white">Privacy (POPIA)</Link></p>
          </div>
        </div>
        <p className="pb-6 text-center text-xs text-navy-100/70">© {new Date().getFullYear()} Pilot File. Short courses are skills courses and do not replace the SACAA Remote Pilot Certificate (RPC).</p>
      </footer>
    </div>
  )
}

export function RequireAuth({ children, role }: { children: React.ReactNode; role?: 'admin' | 'employer' }) {
  const { session, profile, loading } = useAuth()
  if (loading || (session && !profile)) return <div className="py-16 text-center text-slate-500">Loading…</div>
  if (!session) {
    return (
      <div className="mx-auto max-w-md py-16 text-center">
        <h1 className="text-xl font-bold text-navy-900">Please sign in</h1>
        <p className="mt-2 text-slate-600">You need a free Pilot File account for this page.</p>
        <div className="mt-6 flex justify-center gap-3">
          <Link to={`/login?next=${encodeURIComponent(location.pathname)}`} className="rounded-lg bg-navy-900 px-4 py-2.5 text-sm font-semibold text-white">Sign in</Link>
          <Link to="/signup" className="rounded-lg px-4 py-2.5 text-sm font-semibold text-navy-900 ring-1 ring-slate-300">Join free</Link>
        </div>
      </div>
    )
  }
  if (role === 'admin' && profile?.role !== 'admin') return <p className="py-16 text-center text-slate-600">This page is for Pilot File admins.</p>
  return <>{children}</>
}
