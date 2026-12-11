export const rand = (cents: number | null | undefined) =>
  'R' + ((cents ?? 0) / 100).toLocaleString('en-ZA', { minimumFractionDigits: 0, maximumFractionDigits: 2 }).replace(/ /g, ' ')

export const fmtDate = (d: string | null | undefined, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }) =>
  d ? new Date(d.length === 10 ? d + 'T00:00:00' : d).toLocaleDateString('en-ZA', opts) : ''

export const fmtRange = (a: string, b: string) => {
  if (a === b) return fmtDate(a, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })
  const s = new Date(a + 'T00:00:00'), e = new Date(b + 'T00:00:00')
  const sameMonth = s.getMonth() === e.getMonth() && s.getFullYear() === e.getFullYear()
  return sameMonth
    ? `${s.getDate()} to ${fmtDate(b, { day: 'numeric', month: 'long', year: 'numeric' })}`
    : `${fmtDate(a, { day: 'numeric', month: 'short' })} to ${fmtDate(b, { day: 'numeric', month: 'short', year: 'numeric' })}`
}

export const hours = (minutes: number) => {
  const h = Math.floor(minutes / 60), m = minutes % 60
  return `${h}:${String(m).padStart(2, '0')}`
}

export const levelLabel = (courseTitle: string, level: string) => (level === 'Course' ? courseTitle : `${courseTitle}: ${level}`)

export const today = () => new Date().toISOString().slice(0, 10)
