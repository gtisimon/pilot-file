// Printable remote pilot logbook: numbered pages with page totals, totals brought forward, and signature lines.
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { supabase } from '../lib/supabase'
import { printPage } from '../lib/native'
import { cachedEntries, sync, type Entry } from '../lib/offlineLogbook'
import { fmtDate, hours } from '../lib/format'
import { Button, Field, Input } from '../components/ui'

const ROWS_PER_PAGE = 12
type Tot = { flights: number; pic: number; dual: number; instr: number; night: number; bvlos: number; sim: number; total: number }
const zero = (): Tot => ({ flights: 0, pic: 0, dual: 0, instr: 0, night: 0, bvlos: 0, sim: 0, total: 0 })
function add(t: Tot, e: Entry) {
  if (e.session_type === 'Simulator') { t.sim += e.minutes; return t }
  t.flights += e.flights; t.total += e.minutes
  if (e.role === 'PIC') t.pic += e.minutes
  if (e.role === 'Student') t.dual += e.minutes
  if (e.role === 'Instructor') t.instr += e.minutes
  if (e.day_night === 'Night') t.night += e.minutes
  if (e.operation === 'BVLOS') t.bvlos += e.minutes
  return t
}
const sum = (a: Tot, b: Tot): Tot => ({ flights: a.flights + b.flights, pic: a.pic + b.pic, dual: a.dual + b.dual, instr: a.instr + b.instr, night: a.night + b.night, bvlos: a.bvlos + b.bvlos, sim: a.sim + b.sim, total: a.total + b.total })
const tm = (m: number) => (m ? hours(m) : '')
const dmy = (d: string | null | undefined) => (d ? d.slice(0, 10).split('-').reverse().join('/') : '')

export default function LogbookPrint() {
  const { profile } = useAuth()
  const uid = profile!.id
  const [all, setAll] = useState<Entry[]>(() => cachedEntries(uid))
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  useEffect(() => { sync(uid).then(() => setAll(cachedEntries(uid))).catch(() => undefined) }, [uid])

  const sorted = useMemo(() => [...all].sort((a, b) => (a.flight_date + (a.takeoff_time ?? '') + a.created_at).localeCompare(b.flight_date + (b.takeoff_time ?? '') + b.created_at)), [all])
  const before = sorted.filter((e) => from && e.flight_date < from).reduce(add, zero())
  const rows = sorted.filter((e) => (!from || e.flight_date >= from) && (!to || e.flight_date <= to))
  const pages: Entry[][] = []
  for (let i = 0; i < rows.length; i += ROWS_PER_PAGE) pages.push(rows.slice(i, i + ROWS_PER_PAGE))

  async function print() {
    await supabase.from('logbook_prints').insert({ from_date: from || rows[0]?.flight_date || null, to_date: to || rows.at(-1)?.flight_date || null, entries: rows.length })
    await printPage('Pilot File logbook')
  }

  let carried = before
  return (
    <div className="bg-white">
      <style>{`@page { size: A4 landscape; margin: 10mm } @media print { .no-print { display: none !important } .page { break-after: page } body { background: #fff } }`}</style>
      <div className="no-print bg-navy-950 pt-safe" />
      <div className="no-print mx-auto max-w-5xl space-y-4 p-6">
        <Link to="/logbook" className="text-sm text-navy-600">← Back to logbook</Link>
        <h1 className="text-2xl font-bold text-navy-900">Print logbook</h1>
        <p className="text-sm text-slate-600">Print on A4 (landscape) or save as PDF, sign each page, and file the pages in order in your logbook binder. SACAA asks for electronic logbooks to be printed at least every 90 days.</p>
        <div className="flex flex-wrap items-end gap-3">
          <Field label="From (optional)"><Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></Field>
          <Field label="To (optional)"><Input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></Field>
          <Button onClick={print} disabled={!rows.length}>Print {pages.length} page{pages.length === 1 ? '' : 's'}</Button>
        </div>
      </div>

      {pages.map((page, pi) => {
        const pageTot = page.reduce(add, zero())
        const bf = carried
        carried = sum(carried, pageTot)
        return (
          <section key={pi} className="page mx-auto max-w-[1100px] p-4 text-[10px] leading-tight text-black">
            <header className="mb-2 flex items-end justify-between border-b-2 border-black pb-1">
              <div>
                <p className="text-sm font-bold">REMOTE PILOT LOGBOOK</p>
                <p>Kept in terms of SACAA Civil Aviation Regulations Part 101 (reg. 101.03.7)</p>
              </div>
              <div className="text-right">
                <p>Pilot: <b>{profile!.full_name}</b> · Licence (RPL/RPC) no: <b>{profile!.rpc_number || '__________'}</b></p>
                <p>Page {pi + 1} of {pages.length} · Printed {fmtDate(new Date().toISOString())}</p>
              </div>
            </header>
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-gray-100">
                  {['Date', 'RPA make / model', 'Class', 'Reg.', 'Take-off place / time', 'Landing place / time', 'Ops', 'Flts', 'PIC', 'Dual', 'Instr.', 'Night', 'BVLOS', 'Sim.', 'Remarks', 'Instructor name / licence', 'Instr. signature'].map((h) => (
                    <th key={h} className="border border-black px-1 py-1 text-left font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {page.map((e) => {
                  const sim = e.session_type === 'Simulator'
                  return (
                    <tr key={e.id} className="h-7 align-top">
                      <td className="border border-black px-1">{dmy(e.flight_date)}</td>
                      <td className="border border-black px-1">{sim ? `SIM: ${e.aircraft}` : e.aircraft}</td>
                      <td className="border border-black px-1">{sim ? '' : e.rpa_class}</td>
                      <td className="border border-black px-1">{e.registration}</td>
                      <td className="border border-black px-1">{e.takeoff_place ?? e.location}{e.takeoff_time && ` ${e.takeoff_time.slice(0, 5)}`}</td>
                      <td className="border border-black px-1">{e.landing_place ?? (sim ? '' : e.takeoff_place ?? e.location)}{e.landing_time && ` ${e.landing_time.slice(0, 5)}`}</td>
                      <td className="border border-black px-1">{sim ? '' : `${e.operation} ${e.day_night === 'Night' ? 'N' : 'D'}`}</td>
                      <td className="border border-black px-1 text-right">{sim ? '' : e.flights}</td>
                      <td className="border border-black px-1 text-right">{!sim && e.role === 'PIC' ? tm(e.minutes) : ''}</td>
                      <td className="border border-black px-1 text-right">{!sim && e.role === 'Student' ? tm(e.minutes) : ''}</td>
                      <td className="border border-black px-1 text-right">{!sim && e.role === 'Instructor' ? tm(e.minutes) : ''}</td>
                      <td className="border border-black px-1 text-right">{!sim && e.day_night === 'Night' ? tm(e.minutes) : ''}</td>
                      <td className="border border-black px-1 text-right">{!sim && e.operation === 'BVLOS' ? tm(e.minutes) : ''}</td>
                      <td className="border border-black px-1 text-right">{sim ? tm(e.minutes) : ''}</td>
                      <td className="border border-black px-1">{[e.purpose, e.remarks].filter(Boolean).join('. ')}</td>
                      <td className="border border-black px-1">{e.instructor_name}{e.instructor_licence && ` / ${e.instructor_licence}`}</td>
                      <td className="border border-black px-1">{e.instructor_signed ? `Certified ${dmy(e.signed_at)}` : ''}</td>
                    </tr>
                  )
                })}
                {Array.from({ length: ROWS_PER_PAGE - page.length }).map((_, i) => <tr key={`blank${i}`} className="h-7">{Array.from({ length: 17 }).map((__, j) => <td key={j} className="border border-black" />)}</tr>)}
              </tbody>
              <tfoot className="font-semibold">
                {([['Totals this page', pageTot], ['Brought forward', bf], ['Totals to date', sum(bf, pageTot)]] as const).map(([label, t]) => (
                  <tr key={label} className="bg-gray-50">
                    <td colSpan={7} className="border border-black px-1 text-right">{label}</td>
                    <td className="border border-black px-1 text-right">{t.flights}</td>
                    {[t.pic, t.dual, t.instr, t.night, t.bvlos, t.sim].map((v, i) => <td key={i} className="border border-black px-1 text-right">{hours(v)}</td>)}
                    <td colSpan={3} className="border border-black px-1">Total flight time: {hours(t.total)}</td>
                  </tr>
                ))}
              </tfoot>
            </table>
            <footer className="mt-3 flex justify-between gap-6">
              <p>I certify that the entries on this page are true and correct.</p>
              <p>Pilot signature: ______________________________ &nbsp; Date: ______________</p>
            </footer>
          </section>
        )
      })}
      {!rows.length && <p className="no-print p-6 text-center text-slate-500">No entries in this period.</p>}
    </div>
  )
}
