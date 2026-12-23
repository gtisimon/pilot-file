import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { BookOpen, Briefcase, GraduationCap, Home, LayoutGrid, LogOut, Mail, Menu, Phone, Plane, ShoppingBag, ShieldCheck, Store, UserRound, UserSearch, X } from 'lucide-react'
import { useFeature } from '../lib/settings'
import { useAuth } from '../lib/auth'
import { CONTACT_EMAIL, CONTACT_PHONE } from '../lib/supabase'
import { ButtonLink, Mark, cx } from './ui'
import PolicyGate from './PolicyGate'
import { Avatar } from './Avatar'

const navCls = ({ isActive }: { isActive: boolean }) =>
  cx(
    'relative whitespace-nowrap rounded-lg px-2 py-2 xl:px-3 text-[13px] font-bold tracking-wide transition',
    isActive ? 'text-white after:absolute after:inset-x-2 xl:after:inset-x-3 after:-bottom-[13px] after:h-0.5 after:rounded-full after:bg-amber-brand' : 'text-navy-200 hover:text-white',
  )

export function Logo({ light, small }: { light?: boolean; small?: boolean }) {
  return (
    <span className="flex shrink-0 items-center gap-2.5 whitespace-nowrap">
      <Mark className={small ? 'h-8 w-8' : 'h-9 w-9'} />
      <span className={cx('display text-[26px] leading-none tracking-wide', light ? 'text-white' : 'text-navy-900')}>
        Pilot <span className="text-amber-brand">File</span>
      </span>
    </span>
  )
}

export default function Layout() {
  const { session, profile, signOut } = useAuth()
  const market = useFeature('marketplace_enabled')
  const [open, setOpen] = useState(false)
  const nav = useNavigate()
  const loc = useLocation()
  useEffect(() => { setOpen(false); window.scrollTo(0, 0) }, [loc.pathname])

  const items: { to: string; label: string; icon: typeof Home; show?: boolean; badge?: string }[] = [
    { to: '/courses', label: 'Courses', icon: GraduationCap },
    { to: '/logbook', label: 'Logbook', icon: BookOpen },
    { to: '/jobs', label: 'Jobs', icon: Briefcase },
    { to: '/projects', label: 'Projects', icon: Plane },
    { to: '/market', label: 'Buy & sell', icon: ShoppingBag, show: market || profile?.role === 'admin', badge: market ? undefined : 'Preview' },
    { to: '/resources', label: 'Resources', icon: LayoutGrid },
    { to: '/pilots', label: 'Pilots', icon: UserSearch, show: profile?.role === 'employer' || profile?.role === 'admin' },
    { to: '/employer', label: 'Employer', icon: Store, show: profile?.role === 'employer' },
    { to: '/admin', label: 'Admin', icon: ShieldCheck, show: profile?.role === 'admin' },
  ]
  const visible = items.filter((i) => i.show !== false)

  return (
    <div className="flex min-h-screen flex-col">
      <PolicyGate />
      <header className="sticky top-0 z-40 border-b border-white/10 bg-navy-950/90 pt-[env(safe-area-inset-top)] text-white backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1520px] items-center justify-between gap-4 px-4 lg:gap-2 lg:px-6 xl:gap-4 xl:px-10">
          <Link to="/" aria-label="Pilot File home"><Logo light /></Link>
          <nav className="hidden items-center gap-0.5 lg:flex">
            {visible.map((i) => (
              <NavLink key={i.to} to={i.to} className={navCls}>
                {i.label}
                {i.badge && <span className="ml-1.5 rounded bg-amber-brand/20 px-1 py-px text-[9px] font-extrabold uppercase text-amber-brand">{i.badge}</span>}
              </NavLink>
            ))}
          </nav>
          <div className="hidden items-center gap-2 lg:flex">
            {session ? (
              <>
                <NavLink to="/account" className={(a) => cx(navCls(a), 'flex items-center gap-2')}><Avatar path={profile?.avatar_path} name={profile?.full_name} size="xs" className="!ring-white/30" />My account</NavLink>
                <button className="rounded-lg p-2 text-navy-200 hover:bg-white/10 hover:text-white" title="Sign out" onClick={async () => { await signOut(); nav('/') }}><LogOut size={18} /></button>
              </>
            ) : (
              <>
                <NavLink to="/login" className={navCls}>Sign in</NavLink>
                <ButtonLink to="/signup" variant="accent" className="!h-10 !px-4">Join free</ButtonLink>
              </>
            )}
          </div>
          <div className="flex items-center gap-2 lg:hidden">
            {!session && <ButtonLink to="/signup" variant="accent" className="!h-9 !px-3.5 !text-xs">Join free</ButtonLink>}
            <button className="rounded-lg p-2 text-white hover:bg-white/10" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}>
              {open ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>
        {open && (
          <nav className="max-h-[80vh] overflow-y-auto border-t border-white/10 px-4 pb-6 pt-3 lg:hidden">
            <div className="grid grid-cols-2 gap-2">
              {visible.map(({ to, label, icon: Icon, badge }) => (
                <NavLink key={to} to={to} className={({ isActive }) => cx('flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-bold ring-1', isActive ? 'bg-amber-brand text-on-accent ring-amber-brand' : 'bg-white/5 text-white ring-white/10')}>
                  <Icon size={18} />{label}{badge && <span className="text-[9px] uppercase opacity-70">{badge}</span>}
                </NavLink>
              ))}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {session ? (
                <>
                  <NavLink to="/account" className="flex items-center gap-3 rounded-xl bg-white/5 px-3.5 py-3 text-sm font-bold ring-1 ring-white/10"><Avatar path={profile?.avatar_path} name={profile?.full_name} size="xs" className="!ring-white/30" />My account</NavLink>
                  <button className="flex items-center gap-3 rounded-xl bg-white/5 px-3.5 py-3 text-left text-sm font-bold text-navy-200 ring-1 ring-white/10" onClick={async () => { setOpen(false); await signOut(); nav('/') }}><LogOut size={18} />Sign out</button>
                </>
              ) : (
                <NavLink to="/login" className="col-span-2 flex items-center justify-center gap-2 rounded-xl bg-white/5 px-3.5 py-3 text-sm font-bold ring-1 ring-white/10"><UserRound size={18} />Sign in</NavLink>
              )}
            </div>
          </nav>
        )}
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-8 lg:pb-16">
        <Outlet />
      </main>

      <footer className="relative overflow-hidden bg-navy-950 pb-24 text-navy-200 lg:pb-0">
        <div className="pointer-events-none absolute inset-0 bg-contours opacity-60" />
        <div className="relative mx-auto max-w-[1520px] px-4 lg:px-10 pt-14">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
            <div>
              <Logo light />
              <p className="mt-4 max-w-xs text-sm leading-relaxed">Drone training, a free SACAA Part 101 logbook and drone work, in one place. Courses at Virginia Airport, Durban North.</p>
            </div>
            <FooterCol title="Pilot File">
              <Link to="/courses">Short courses</Link>
              <Link to="/logbook">Free logbook</Link>
              <Link to="/jobs">Drone jobs</Link>
              <Link to="/projects">Projects</Link>
              <Link to="/resources">Resources</Link>
            </FooterCol>
            <FooterCol title="Contact">
              <a href={`mailto:${CONTACT_EMAIL}`} className="inline-flex items-center gap-2"><Mail size={14} />{CONTACT_EMAIL}</a>
              <a href={`tel:${CONTACT_PHONE.replace(/\s/g, '')}`} className="inline-flex items-center gap-2"><Phone size={14} />{CONTACT_PHONE}</a>
              <Link to="/hire">Hire pilots or request training</Link>
            </FooterCol>
            <FooterCol title="Policies">
              <Link to="/terms-of-use">Terms of use</Link>
              <Link to="/terms">Booking terms and refunds</Link>
              <Link to="/privacy">Privacy (POPIA)</Link>
            </FooterCol>
          </div>
          <div className="mt-12 flex flex-col gap-3 border-t border-white/10 py-6 text-xs text-navy-300 sm:flex-row sm:items-center sm:justify-between">
            <p>© {new Date().getFullYear()} Pilot File. Training by Focus Air, SACAA/1174/ATO.</p>
            <p className="max-w-xl sm:text-right">Short courses are skills courses and do not replace the SACAA Remote Pilot Certificate (RPC).</p>
          </div>
        </div>
      </footer>

      {/* Phone tab bar */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden" aria-label="Main">
        <div className="mx-auto grid max-w-md grid-cols-5">
          {[
            { to: '/', label: 'Home', icon: Home, end: true },
            { to: '/courses', label: 'Courses', icon: GraduationCap },
            { to: '/logbook', label: 'Logbook', icon: BookOpen },
            { to: '/jobs', label: 'Jobs', icon: Briefcase },
            { to: session ? '/account' : '/login', label: session ? 'Account' : 'Sign in', icon: UserRound },
          ].map(({ to, label, icon: Icon, end }) => (
            <NavLink key={label} to={to} end={end} className={({ isActive }) => cx('flex flex-col items-center gap-1 pb-2 pt-2.5 text-[10.5px] font-bold', isActive ? 'text-navy-900' : 'text-slate-400')}>
              {({ isActive }) => (
                <>
                  <span className={cx('flex h-7 w-12 items-center justify-center rounded-full transition', isActive && 'bg-amber-brand/20 text-navy-900')}>{label === 'Account' && profile?.avatar_path ? <Avatar path={profile.avatar_path} name={profile.full_name} size="xs" className={cx('!h-6 !w-6', isActive ? '!ring-amber-brand' : '!ring-slate-200')} /> : <Icon size={20} strokeWidth={isActive ? 2.4 : 2} />}</span>
                  {label}
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}

function FooterCol({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-4 text-xs font-extrabold uppercase tracking-[0.18em] text-white">{title}</p>
      <div className="flex flex-col gap-2.5 text-sm [&_a:hover]:text-amber-brand [&_a]:transition">{children}</div>
    </div>
  )
}

export function RequireAuth({ children, role }: { children: React.ReactNode; role?: 'admin' | 'employer' }) {
  const { session, profile, loading } = useAuth()
  if (loading || (session && !profile)) return <div className="py-16 text-center text-slate-500">Loading…</div>
  if (!session) {
    return (
      <div className="mx-auto max-w-md py-16 text-center">
        <Mark className="mx-auto h-14 w-14" />
        <h1 className="display mt-5 text-4xl text-navy-900">Please sign in</h1>
        <p className="mt-2 text-slate-600">You need a free Pilot File account for this page.</p>
        <div className="mt-6 flex justify-center gap-3">
          <ButtonLink to={`/login?next=${encodeURIComponent(location.pathname)}`}>Sign in</ButtonLink>
          <ButtonLink to="/signup" variant="accent">Join free</ButtonLink>
        </div>
      </div>
    )
  }
  if (role === 'admin' && profile?.role !== 'admin') return <p className="py-16 text-center text-slate-600">This page is for Pilot File admins.</p>
  return <>{children}</>
}
