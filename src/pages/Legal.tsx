import { CONTACT_EMAIL, CONTACT_PHONE } from '../lib/supabase'
import { Card, PageTitle } from '../components/ui'

// NOTE: placeholder policy wording. Simon to confirm the operating company, refund terms and class minimums.
export function Terms() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle title="Booking terms and refunds" />
      <Card className="prose-pf text-slate-700">
        <h2>Prices and payment</h2>
        <p>Prices are per person and include VAT. Online bookings are paid in full at the time of booking through Paystack. Company bookings may pay by EFT against an invoice; the seat is held for 48 hours and confirmed when payment arrives.</p>
        <h2>Cancellations by you</h2>
        <ul>
          <li>14 days or more before the course starts: full refund.</li>
          <li>7 to 13 days before: 50% refund.</li>
          <li>Less than 7 days before, or not attending: no refund.</li>
          <li>You may move to another date of the same course once, free of charge, if you tell us at least 7 days before the course starts.</li>
          <li>You may send someone else in your place at no charge. Tell us their name before the course starts.</li>
        </ul>
        <h2>Changes by us</h2>
        <p>Classes need a minimum of 4 students. If a date does not reach the minimum, or must be moved for weather, safety or instructor reasons, we will offer you another date or a full refund.</p>
        <h2>On the day</h2>
        <p>Students must follow the instructor's safety briefing. Flying may be paused or cancelled for weather or safety. Students under 18 need a guardian's written consent.</p>
        <h2>What the courses are</h2>
        <p>Short courses are skills courses. They do not replace the SACAA Remote Pilot Certificate (RPC) and do not on their own authorise commercial drone operations. Training is delivered by Focus Air, SACAA/1174/ATO.</p>
        <h2>Contact</h2>
        <p>{CONTACT_EMAIL} · {CONTACT_PHONE}</p>
      </Card>
    </div>
  )
}

export function Privacy() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle title="Privacy policy (POPIA)" />
      <Card className="prose-pf text-slate-700">
        <p>Pilot File collects only what it needs to run bookings, your logbook and the jobs board, and handles it under the Protection of Personal Information Act (POPIA).</p>
        <h2>What we collect</h2>
        <ul>
          <li>Bookings: names, email, phone, company and attendee names.</li>
          <li>Accounts: your name, email and anything you add to your profile.</li>
          <li>Logbook: the flights you record. Only you can see them.</li>
          <li>Jobs: your profile is shown to approved employers only if you switch on "Visible to employers", and to employers whose jobs you apply for.</li>
        </ul>
        <h2>Payments</h2>
        <p>Card payments are processed by Paystack. We never see or store your card details.</p>
        <h2>Your rights</h2>
        <p>You can view and update your details in your account, export or print your logbook at any time, and ask us to delete your account and data by emailing {CONTACT_EMAIL}. SACAA requires pilots to keep logbooks for at least 60 months after their licence lapses, so print or export your logbook before asking us to delete it.</p>
        <h2>Where data is kept</h2>
        <p>Data is stored with Supabase (hosted in the EU) and protected by access rules so each person sees only what they are allowed to.</p>
      </Card>
    </div>
  )
}
