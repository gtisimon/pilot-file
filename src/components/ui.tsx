import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react'
import { Link } from 'react-router-dom'

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' | 'danger'; busy?: boolean }
const btnBase = 'inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed'
const btnVariants = {
  primary: 'bg-navy-900 text-white hover:bg-navy-700',
  secondary: 'bg-white text-navy-900 ring-1 ring-slate-300 hover:bg-slate-50',
  ghost: 'text-navy-700 hover:bg-navy-50',
  danger: 'bg-red-600 text-white hover:bg-red-700',
}
export function Button({ variant = 'primary', busy, className, children, disabled, ...rest }: BtnProps) {
  return (
    <button className={cx(btnBase, btnVariants[variant], className)} disabled={disabled || busy} {...rest}>
      {busy && <Spinner small />}
      {children}
    </button>
  )
}
export function ButtonLink({ to, variant = 'primary', className, children }: { to: string; variant?: keyof typeof btnVariants; className?: string; children: ReactNode }) {
  return <Link to={to} className={cx(btnBase, btnVariants[variant], className)}>{children}</Link>
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cx('rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200', className)}>{children}</div>
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-slate-700">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    </label>
  )
}
const inputCls = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-navy-600 focus:ring-2 focus:ring-navy-100'
export const Input = (p: InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={cx(inputCls, p.className)} />
export const Textarea = (p: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea rows={4} {...p} className={cx(inputCls, p.className)} />
export const Select = (p: SelectHTMLAttributes<HTMLSelectElement>) => <select {...p} className={cx(inputCls, p.className)} />

export function Spinner({ small }: { small?: boolean }) {
  return <span className={cx('inline-block animate-spin rounded-full border-2 border-current border-t-transparent', small ? 'h-4 w-4' : 'h-6 w-6')} aria-label="Loading" />
}
export function Loading() {
  return <div className="flex justify-center py-16 text-navy-700"><Spinner /></div>
}

export function Alert({ kind = 'info', children }: { kind?: 'info' | 'error' | 'success' | 'warn'; children: ReactNode }) {
  const c = { info: 'bg-navy-50 text-navy-800', error: 'bg-red-50 text-red-800', success: 'bg-emerald-50 text-emerald-800', warn: 'bg-amber-50 text-amber-900' }[kind]
  return <div className={cx('rounded-lg px-4 py-3 text-sm', c)} role={kind === 'error' ? 'alert' : undefined}>{children}</div>
}

export function Badge({ tone = 'slate', children }: { tone?: 'slate' | 'green' | 'amber' | 'red' | 'blue'; children: ReactNode }) {
  const c = { slate: 'bg-slate-100 text-slate-700', green: 'bg-emerald-100 text-emerald-800', amber: 'bg-amber-100 text-amber-800', red: 'bg-red-100 text-red-700', blue: 'bg-navy-100 text-navy-800' }[tone]
  return <span className={cx('inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold', c)}>{children}</span>
}

export function PageTitle({ title, sub, action }: { title: string; sub?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-navy-900 sm:text-3xl">{title}</h1>
        {sub && <p className="mt-1 text-slate-600">{sub}</p>}
      </div>
      {action}
    </div>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">{children}</div>
}

export const statusTone = (s: string): 'green' | 'amber' | 'red' | 'slate' | 'blue' =>
  ({ paid: 'green', open: 'green', hired: 'green', approved: 'green', pending: 'amber', awaiting_eft: 'amber', submitted: 'blue', shortlisted: 'blue', scheduled: 'blue', cancelled: 'red', expired: 'slate', refunded: 'slate', declined: 'slate', closed: 'slate' } as const)[s] ?? 'slate'

export const statusLabel = (s: string) => ({ awaiting_eft: 'Awaiting EFT', pending: 'Payment pending' } as Record<string, string>)[s] ?? s.charAt(0).toUpperCase() + s.slice(1)

export { cx }
