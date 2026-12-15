import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react'
import { Link } from 'react-router-dom'

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

type Variant = 'primary' | 'accent' | 'secondary' | 'ghost' | 'danger' | 'light'
type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; busy?: boolean }
const btnBase =
  'inline-flex h-11 items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold tracking-tight transition duration-200 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-brand/40'
const btnVariants: Record<Variant, string> = {
  primary: 'bg-navy-900 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.12),0_6px_16px_-8px_rgb(12_26_56/0.6)] hover:bg-navy-800',
  accent: 'bg-amber-brand text-on-accent shadow-[inset_0_1px_0_rgb(255_255_255/0.25),0_8px_24px_-10px_var(--color-amber-brand)] hover:brightness-110',
  secondary: 'bg-white text-navy-900 ring-1 ring-slate-200 shadow-sm hover:ring-navy-300 hover:bg-navy-50/40',
  ghost: 'text-navy-700 hover:bg-navy-50',
  danger: 'bg-red-600 text-white hover:bg-red-700',
  light: 'bg-white/10 text-white ring-1 ring-white/20 backdrop-blur hover:bg-white/15',
}
export function Button({ variant = 'primary', busy, className, children, disabled, ...rest }: BtnProps) {
  return (
    <button className={cx(btnBase, btnVariants[variant], className)} disabled={disabled || busy} {...rest}>
      {busy && <Spinner small />}
      {children}
    </button>
  )
}
export function ButtonLink({ to, variant = 'primary', className, children }: { to: string; variant?: Variant; className?: string; children: ReactNode }) {
  return <Link to={to} className={cx(btnBase, btnVariants[variant], className)}>{children}</Link>
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cx('rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card sm:p-6', className)}>{children}</div>
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-bold text-navy-900">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-xs text-slate-500">{hint}</span>}
    </label>
  )
}
const inputCls =
  'w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-[15px] text-navy-900 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-navy-500 focus:bg-white focus:ring-4 focus:ring-navy-100'
export const Input = (p: InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={cx(inputCls, 'min-h-11', p.className)} />
export const Textarea = (p: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea rows={4} {...p} className={cx(inputCls, p.className)} />
export const Select = (p: SelectHTMLAttributes<HTMLSelectElement>) => <select {...p} className={cx(inputCls, 'min-h-11', p.className)} />

export function Spinner({ small }: { small?: boolean }) {
  return <span className={cx('inline-block animate-spin rounded-full border-2 border-current border-t-transparent', small ? 'h-4 w-4' : 'h-7 w-7')} aria-label="Loading" />
}
export function Loading() {
  return <div className="flex justify-center py-24 text-navy-500"><Spinner /></div>
}

export function Alert({ kind = 'info', children }: { kind?: 'info' | 'error' | 'success' | 'warn'; children: ReactNode }) {
  const c = {
    info: 'bg-navy-50 text-navy-800 border-navy-400',
    error: 'bg-red-50 text-red-800 border-red-500',
    success: 'bg-emerald-50 text-emerald-800 border-emerald-500',
    warn: 'bg-amber-50 text-amber-900 border-amber-brand',
  }[kind]
  return <div className={cx('rounded-xl border-l-4 px-4 py-3 text-sm leading-relaxed', c)} role={kind === 'error' ? 'alert' : undefined}>{children}</div>
}

export function Badge({ tone = 'slate', children }: { tone?: 'slate' | 'green' | 'amber' | 'red' | 'blue'; children: ReactNode }) {
  const c = {
    slate: 'bg-slate-100 text-slate-700 ring-slate-200',
    green: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    amber: 'bg-amber-50 text-amber-800 ring-amber-200',
    red: 'bg-red-50 text-red-700 ring-red-200',
    blue: 'bg-navy-50 text-navy-700 ring-navy-100',
  }[tone]
  const dot = { slate: 'bg-slate-400', green: 'bg-emerald-500', amber: 'bg-amber-500', red: 'bg-red-500', blue: 'bg-navy-500' }[tone]
  return (
    <span className={cx('inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold ring-1 ring-inset', c)}>
      <span className={cx('h-1.5 w-1.5 rounded-full', dot)} />
      {children}
    </span>
  )
}

/** Small uppercase label with an amber tick, used above headings. */
export function Eyebrow({ children, light }: { children: ReactNode; light?: boolean }) {
  return (
    <p className={cx('flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.18em]', light ? 'text-amber-brand' : 'text-navy-600')}>
      <span className="h-px w-6 bg-amber-brand" />
      {children}
    </p>
  )
}

/** Heading used inside a page (not full width). */
export function PageTitle({ title, sub, action }: { title: string; sub?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-6 mt-2 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="display text-4xl text-navy-900 sm:text-5xl">{title}</h1>
        {sub && <p className="mt-2 max-w-2xl text-slate-600">{sub}</p>}
      </div>
      {action}
    </div>
  )
}

/** Full-width dark header band for the top of a section page. */
export function PageHero({ eyebrow, title, sub, action, children }: { eyebrow?: string; title: ReactNode; sub?: ReactNode; action?: ReactNode; children?: ReactNode }) {
  return (
    <section className="bleed -mt-8 mb-8 overflow-hidden bg-navy-950 text-white sm:mb-10">
      <div className="pointer-events-none absolute inset-0 bg-contours opacity-80" />
      <div className="pointer-events-none absolute -right-40 -top-40 h-96 w-96 rounded-full bg-navy-500/30 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-48 left-1/4 h-80 w-80 rounded-full bg-amber-brand/10 blur-3xl" />
      <div className="relative mx-auto max-w-6xl px-4 pb-10 pt-10 sm:pb-14 sm:pt-14">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="min-w-0 max-w-3xl">
            {eyebrow && <Eyebrow light>{eyebrow}</Eyebrow>}
            <h1 className="display mt-3 text-5xl sm:text-6xl">{title}</h1>
            {sub && <p className="mt-4 max-w-2xl text-base leading-relaxed text-navy-100/80 sm:text-lg">{sub}</p>}
          </div>
          {action && <div className="flex flex-wrap gap-2">{action}</div>}
        </div>
        {children}
      </div>
    </section>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white/60 px-6 py-12 text-center text-sm text-slate-500">
      <svg className="mx-auto mb-3 h-10 w-10 text-slate-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><circle cx="6" cy="6" r="3" /><circle cx="18" cy="6" r="3" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="18" r="3" /><path d="M8 8l8 8M16 8l-8 8" /></svg>
      {children}
    </div>
  )
}

/** Big date block like a departure board: day number over short month. */
export function DateBlock({ date, dark }: { date: string; dark?: boolean }) {
  const d = new Date(date + 'T00:00:00')
  return (
    <div className={cx('flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-xl', dark ? 'bg-white/10 text-white ring-1 ring-white/15' : 'bg-navy-900 text-white')}>
      <span className="font-display text-[28px] font-bold leading-none">{d.getDate()}</span>
      <span className="mt-0.5 text-[10px] font-extrabold uppercase tracking-widest text-amber-brand">{d.toLocaleDateString('en-ZA', { month: 'short' })}</span>
    </div>
  )
}

/** Seats bar: how full a class is. */
export function Seats({ left, total = 8 }: { left: number; total?: number }) {
  const cap = Math.max(total, left)
  const taken = Math.max(0, cap - left)
  return (
    <div className="flex items-center gap-2">
      <div className="flex gap-0.5">
        {Array.from({ length: cap }).map((_, i) => (
          <span key={i} className={cx('h-2 w-1.5 rounded-sm', i < taken ? 'bg-slate-300' : left <= 3 ? 'bg-amber-brand' : 'bg-emerald-500')} />
        ))}
      </div>
      <span className={cx('text-xs font-bold', left <= 3 ? 'text-amber-700' : 'text-emerald-700')}>{left} seat{left === 1 ? '' : 's'} left</span>
    </div>
  )
}

export const statusTone = (s: string): 'green' | 'amber' | 'red' | 'slate' | 'blue' =>
  ({ paid: 'green', open: 'green', hired: 'green', approved: 'green', pending: 'amber', awaiting_eft: 'amber', submitted: 'blue', shortlisted: 'blue', scheduled: 'blue', cancelled: 'red', expired: 'slate', refunded: 'slate', declined: 'slate', closed: 'slate' } as const)[s] ?? 'slate'

export const statusLabel = (s: string) => ({ awaiting_eft: 'Awaiting EFT', pending: 'Payment pending' } as Record<string, string>)[s] ?? s.charAt(0).toUpperCase() + s.slice(1)

/** The Pilot File mark, drawn inline so it follows the accent colour. */
export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <rect width="64" height="64" rx="16" fill="#0c1a38" />
      <g fill="none" stroke="var(--color-amber-brand)" strokeWidth="3.5" strokeLinecap="round"><circle cx="17" cy="17" r="8" /><circle cx="47" cy="17" r="8" /><circle cx="17" cy="47" r="8" /><circle cx="47" cy="47" r="8" /></g>
      <path d="M22 22l20 20M42 22L22 42" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
      <rect x="25" y="25" width="14" height="14" rx="4" fill="#fff" /><circle cx="32" cy="32" r="2.6" fill="var(--color-amber-brand)" />
    </svg>
  )
}

export { cx }
