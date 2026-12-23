import { CONTACT_EMAIL, CONTACT_PHONE } from '../lib/supabase'
import { Card, PageHero } from '../components/ui'
import { OPERATOR, PRIVACY_VERSION, TERMS_VERSION } from '../lib/policies'

// NOTE: placeholder policy wording. Simon to confirm the operating company, refund terms and class minimums.
export function Terms() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageHero title="Booking terms and refunds" />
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

const Doc = ({ title, version, children }: { title: string; version: string; children: React.ReactNode }) => (
  <div className="mx-auto max-w-3xl">
    <PageHero title={title} sub={`Version ${version}`} />
    <Card className="prose-pf text-slate-700">{children}</Card>
  </div>
)

// NOTE: drafted for Simon's attorney to review before launch. Placeholders in OPERATOR must be filled in.
export function TermsOfUse() {
  return (
    <Doc title="Terms of Use" version={TERMS_VERSION}>
      <p>These terms govern your use of the Pilot File website and mobile app (the "Platform"), operated by {OPERATOR.name}, registration number {OPERATOR.registration}, of {OPERATOR.address} ("Pilot File", "we", "us"). By creating an account or using the Platform you agree to these terms. If you do not agree, do not use the Platform.</p>
      <p><b>Important clauses.</b> Sections 8, 9, 11 and 12 limit our liability, place risks on you and require you to indemnify us. They are shown here in bold headings so that you can read them carefully, as required by the Consumer Protection Act, 2008 (CPA).</p>

      <h2>1. Who may use the Platform</h2>
      <ul>
        <li>You must be at least 18, or 16 with the written consent of a parent or guardian who also accepts these terms on your behalf.</li>
        <li>You must give true, complete and current information and keep your login details private. You are responsible for everything done through your account.</li>
        <li>Employers must be registered businesses or organisations and must be authorised to act for the business they register.</li>
      </ul>

      <h2>2. What the Platform does</h2>
      <ul>
        <li>Lets you book and pay for drone short courses delivered by Focus Air (SACAA/1174/ATO) and its partners.</li>
        <li>Provides a free electronic remote pilot logbook, free resources and course notes.</li>
        <li>Provides a jobs board and profiles that connect drone pilots with employers.</li>
        <li>Provides a projects marketplace where anyone can post a drone job and operators can quote for it.</li>
        <li>Sells premium digital resources, such as guides and templates.</li>
        <li>When switched on, provides a buy and sell section where users can list drone equipment for sale.</li>
      </ul>
      <p>We may add, change or remove features at any time. Free features are provided "as is" and may be changed or withdrawn without notice.</p>

      <h2>3. Course bookings and payments</h2>
      <ul>
        <li>Course bookings are also governed by our <a href="/terms">Booking Terms and Refund Policy</a>, which form part of these terms.</li>
        <li>Online payments are processed by Paystack. We do not see or store your card details. Paystack's own terms apply to the payment.</li>
        <li>Short courses are skills courses. They do not replace the SACAA Remote Pilot Licence/Certificate and do not on their own authorise you to fly commercially.</li>
        <li>Nothing in these terms takes away your rights under the CPA or the Electronic Communications and Transactions Act, 2002 (ECTA), to the extent those Acts apply.</li>
      </ul>

      <h2>4. The logbook</h2>
      <ul>
        <li>You are solely responsible for the accuracy and completeness of your logbook entries and for meeting SACAA requirements, including Part 101 of the Civil Aviation Regulations (for example printing an electronic logbook at least every 90 days, keeping it for the required period, and producing it to an authorised officer).</li>
        <li>The logbook is a record-keeping tool. We do not certify, verify or warrant entries, and we do not guarantee that SACAA, an ATO or an employer will accept it. Entries marked as signed by an instructor are locked; the instructor's certification is between you and the instructor.</li>
        <li>Making a false logbook entry may be a criminal offence. We may suspend an account and report suspected falsification to the authorities.</li>
        <li>Keep your own printed or exported copy. We are not liable for loss of logbook data, although we take reasonable steps to protect it.</li>
      </ul>

      <h2>5. Profiles, qualifications and uploads</h2>
      <ul>
        <li>You may upload qualifications, certificates and other documents. You confirm that they are genuine, belong to you, are current, and that you may share them.</li>
        <li>A "Verified" mark means only that we have checked the document against information available to us at that time. It is not a guarantee of competence, character or legal authority to operate.</li>
        <li>You keep ownership of your content. You give us a non-exclusive, royalty-free licence to store, display and share it as needed to run the Platform, including showing your profile to approved employers if you choose to be visible or apply for a job.</li>
        <li>We may remove content that is false, unlawful, offensive or breaches these terms.</li>
      </ul>

      <h2>6. Jobs and employers</h2>
      <ul>
        <li>Pilot File is a platform that introduces pilots and employers. We are not an employer, labour broker or agent of either party, and we are not a party to any engagement between them, unless we agree otherwise in writing.</li>
        <li>Employers are responsible for their job adverts, for complying with labour, tax, aviation and other laws, and for their own checks on any pilot, including licences, ROC/UASOC requirements, insurance and medical fitness.</li>
        <li>Pilots are responsible for checking an employer and an opportunity before accepting work, and for operating only within their licence, ratings and the law.</li>
        <li>Employers may use pilot information only to consider them for work, must keep it confidential and secure, and may not copy, sell or market to pilots. Employers become responsible parties under POPIA for information they take off the Platform.</li>
        <li>Requests for staff or drone services sent through the Platform are enquiries only. Any service we supply is subject to a separate written quote and agreement.</li>
      </ul>

      <h2>6A. Projects marketplace</h2>
      <ul>
        <li>Anyone with an account may post a drone job ("project"). Operators may submit a quote ("bid"). Pilot File only introduces the parties. The contract for the work is between the client and the operator, who are each responsible for its terms, payment, insurance, tax and performance.</li>
        <li>An operator who bids confirms that the work will be flown legally: by licensed remote pilots, with registered aircraft, under the operator certificate (ROC/UASOC) stated in the bid, and with any airspace or other approvals the job needs.</li>
        <li>Clients must describe the job honestly, including site hazards, and must have the right to allow the flight and the capture of images or data at the site.</li>
        <li>Contact details are shared between a client and an operator only once a bid is accepted. Do not use them for anything other than that job.</li>
      </ul>

      <h2>6B. Buy and sell</h2>
      <ul>
        <li>Sellers must own the item or have the right to sell it, and the item must not be stolen, counterfeit, under finance or unlawful to sell. Listings must be honest about condition, faults and what is included.</li>
        <li>Pilot File is not a party to any sale, does not hold payment, and does not inspect, guarantee or warrant any item, seller or buyer. The sale and any warranty or return are between buyer and seller.</li>
        <li>When a registered drone changes hands, the buyer and seller are responsible for updating the registration with SACAA.</li>
        <li>We may remove a listing or suspend a user at any time, for example after a report of fraud or a stolen item, and may share information with the police when the law allows.</li>
      </ul>

      <h2>6C. Premium digital resources</h2>
      <ul>
        <li>Premium resources are licensed to you for your own personal and business use. You may not share, resell or publish them, in whole or in part.</li>
        <li>Content is made available in your account as soon as payment clears. Where a cooling-off right under ECTA applies by law, you keep it. If an item is faulty or not as described, tell us within 14 days and we will fix it or refund you.</li>
        <li>Resources are general guidance, as set out in section 8.</li>
      </ul>

      <h2>7. Acceptable use</h2>
      <p>You may not: give false information or impersonate anyone; upload forged or altered documents; harass, discriminate against or spam other users; scrape or copy data from the Platform; interfere with its security or operation; use it for anything unlawful, including unlawful drone operations; or use another person's account.</p>

      <h2>8. Aviation safety and your responsibility</h2>
      <p>Flying drones carries risk of injury, death and damage to property. Resources, checklists and course content are general guidance only and do not replace the regulations, the manufacturer's instructions, your operator's procedures or your own judgement. <b>You fly at your own risk and are solely responsible for complying with the Civil Aviation Act, the Civil Aviation Regulations, airspace restrictions and all other laws whenever you fly.</b></p>

      <h2>9. Limitation of liability</h2>
      <p><b>To the fullest extent the law allows, Pilot File, Focus Air, Drone Analitix, Drone Air and their directors, employees, instructors and agents are not liable for any indirect, special or consequential loss, loss of profit, income, data or opportunity, or any loss arising from: your use of or inability to use the Platform; information or content provided by other users; any engagement between pilots and employers; or any flying you do.</b> Where we are liable, our total liability is limited to the amount you paid us in the 12 months before the claim. Nothing in these terms limits liability that cannot lawfully be limited, including liability for gross negligence or under section 61 of the CPA.</p>

      <h2>10. Availability</h2>
      <p>We aim to keep the Platform available but do not guarantee it will be uninterrupted, error-free or secure at all times. We may suspend it for maintenance, security or reasons outside our control.</p>

      <h2>11. Indemnity</h2>
      <p><b>You indemnify Pilot File and its partners against any claim, loss, damage, fine or cost (including legal costs on an attorney-and-own-client scale) that arises from your breach of these terms, your content, your dealings with other users, or your drone operations.</b></p>

      <h2>12. Suspension and closing accounts</h2>
      <p><b>We may suspend or close your account, or remove content, if you breach these terms, if we suspect fraud or unlawful activity, or if required by law.</b> You may close your account at any time under My account, or by contacting us. Before you do, print or export your logbook: SACAA requires you to keep it for at least 60 months after your licence lapses.</p>

      <h2>13. Intellectual property</h2>
      <p>The Platform, its design, software, course material and content (other than user content) belong to us or our licensors. You may use them only for your personal use of the Platform. Course notes may not be shared or republished.</p>

      <h2>14. Privacy</h2>
      <p>We process personal information as set out in our <a href="/privacy">Privacy Policy</a>, which forms part of these terms.</p>

      <h2>15. Notices and electronic communication</h2>
      <p>You agree that we may communicate with you electronically, and that electronic notices meet any requirement that they be in writing. Our address for legal notices is {OPERATOR.address}.</p>

      <h2>16. Changes to these terms</h2>
      <p>We may update these terms. We will ask you to accept the new version when you next sign in, and you may stop using the Platform if you do not agree.</p>

      <h2>17. General</h2>
      <p>These terms are governed by the laws of the Republic of South Africa. You consent to the jurisdiction of the Magistrate's Court for the district of Durban, KwaZulu-Natal, for any dispute, without limiting your rights under consumer law. If any clause is unenforceable, the rest remain in force. Our failure to enforce a right is not a waiver. These terms, the Booking Terms and the Privacy Policy are the whole agreement between us about the Platform.</p>

      <h2>18. Contact and supplier information (ECTA section 43)</h2>
      <p>{OPERATOR.name} · Registration {OPERATOR.registration} · VAT {OPERATOR.vat} · {OPERATOR.address} · {CONTACT_EMAIL} · {CONTACT_PHONE}</p>
    </Doc>
  )
}

export function Privacy() {
  return (
    <Doc title="Privacy Policy (POPIA)" version={PRIVACY_VERSION}>
      <p>This policy explains how {OPERATOR.name} ("Pilot File", "we") processes your personal information under the Protection of Personal Information Act, 2013 (POPIA). We are the responsible party for information processed through the Pilot File website and app.</p>

      <h2>1. Information we collect</h2>
      <ul>
        <li><b>Account:</b> name, email address, phone number, password (stored encrypted by our authentication provider), the policies you accepted and when.</li>
        <li><b>Bookings:</b> contact details, company and VAT number, attendee names and emails, booking and payment status. Card details are handled only by Paystack.</li>
        <li><b>Pilot profile:</b> licence number, ratings, region, experience, about-me text, qualifications and documents you upload, availability, and whether you are visible to employers.</li>
        <li><b>Logbook:</b> the flights and simulator sessions you record, and instructor names and licence numbers you enter.</li>
        <li><b>Jobs:</b> applications and notes you send; for employers, company details and job adverts; requests for staff or services.</li>
        <li><b>Technical:</b> device and browser information and logs needed to keep the Platform secure and working.</li>
      </ul>
      <p>We do not ask for special personal information (such as health, race or religion) or ID numbers. Please do not upload such information unless a document requires it; if a medical certificate contains health information, you consent to us storing it so that you can share it with employers you choose.</p>

      <h2>2. Why we use it (purpose and lawful basis)</h2>
      <ul>
        <li>To take and manage course bookings, payments, invoices and certificates (performance of a contract).</li>
        <li>To provide your account, logbook, resources and profile (contract and your consent).</li>
        <li>To show your profile to approved employers when you switch on "Visible to employers" or apply for a job (your consent, which you can withdraw at any time).</li>
        <li>To send service messages such as booking confirmations and policy updates (contract and legitimate interest).</li>
        <li>To meet legal duties, including tax records and responding to lawful requests (legal obligation).</li>
        <li>To keep the Platform secure and prevent fraud, including falsified documents or logbooks (legitimate interest).</li>
      </ul>
      <p>We do not sell your information, and we only send marketing if you have opted in.</p>

      <h2>3. Who we share it with</h2>
      <ul>
        <li>Focus Air and its instructors, to deliver the course you booked.</li>
        <li>Approved employers, only as described above. Employers must use it only to consider you for work.</li>
        <li>Operators who process information for us under contract: Supabase (database, storage and authentication), Paystack (payments), Resend (email) and Cloudflare (website hosting).</li>
        <li>Authorities such as SACAA or SARS where the law requires it.</li>
      </ul>

      <h2>4. Information sent outside South Africa</h2>
      <p>Our service providers store information on servers in the European Union and other countries. We use providers bound by data-protection laws or agreements that give protection substantially similar to POPIA, as section 72 requires.</p>

      <h2>5. How long we keep it</h2>
      <p>Booking and financial records are kept for 5 years for tax purposes. Account, profile and logbook information is kept while your account is open and deleted when you delete it under My account, or within 90 days after you ask us to close it, unless the law requires us to keep it longer. Pilots must keep their own logbooks for at least 60 months after their licence lapses, so print or export yours before closing your account.</p>

      <h2>6. Security</h2>
      <p>Information is encrypted in transit, access is limited by role (each user can see only what they are allowed to), documents are stored privately and shared through short-lived links, and payments run through a PCI-DSS compliant provider. If we become aware of a security compromise that affects you, we will tell you and the Information Regulator as POPIA requires.</p>

      <h2>7. Your rights</h2>
      <ul>
        <li>Ask whether we hold your information and request a copy (sections 23 and 24 of POPIA and our PAIA manual).</li>
        <li>Correct or update your information, most of which you can do in your account.</li>
        <li>Ask us to delete your information, or object to processing based on legitimate interest.</li>
        <li>Withdraw consent, for example by switching off "Visible to employers".</li>
        <li>Complain to the Information Regulator: <a href="https://inforegulator.org.za">inforegulator.org.za</a>, complaints.IR@inforegulator.org.za.</li>
      </ul>

      <h2>8. Cookies and local storage</h2>
      <p>We use only the browser storage needed to keep you signed in and to save logbook entries on your device while you are offline. We do not use advertising cookies.</p>

      <h2>9. Contact</h2>
      <p>Information Officer: {OPERATOR.informationOfficer} · {CONTACT_EMAIL} · {CONTACT_PHONE} · {OPERATOR.address}</p>

      <h2>10. Changes</h2>
      <p>If we change this policy we will ask you to accept the new version when you next sign in.</p>
    </Doc>
  )
}
