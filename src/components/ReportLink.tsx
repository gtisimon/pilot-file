import { CONTACT_EMAIL, SITE_URL } from '../lib/supabase'

/** Lets anyone report a post to the office. The app stores require this wherever users can publish something. */
export default function ReportLink({ what }: { what: string }) {
  const q = new URLSearchParams({ subject: `Report a ${what} on Pilot File`, body: `${SITE_URL}${location.pathname}\n\nWhat is wrong with it: ` })
  return <a href={`mailto:${CONTACT_EMAIL}?${q.toString().replace(/\+/g, '%20')}`} className="mt-3 inline-block text-xs text-slate-500 underline">Report this {what}</a>
}
