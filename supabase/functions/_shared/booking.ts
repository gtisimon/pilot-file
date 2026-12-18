// Shared booking helpers for the payments and paystack-webhook functions.
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";
import { BANK, buildInvoicePdf, bytesToBase64 } from "./invoice.ts";

export const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

export function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
}

export function env(name: string, fallback = ""): string {
  return Deno.env.get(name) ?? fallback;
}

export function adminClient(): SupabaseClient {
  return createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });
}

export type BookingRow = {
  id: string;
  reference: string;
  status: string;
  payment_method: string;
  amount_cents: number;
  seats: number;
  contact_name: string;
  email: string;
  phone: string;
  company: string | null;
  vat_number: string | null;
  paystack_reference: string | null;
  hold_expires_at: string | null;
  emails_sent: string[];
  notes: string | null;
  session: {
    start_date: string;
    end_date: string;
    venue: string;
    capacity: number;
    level: { name: string; days: number; course: { title: string; slug: string } };
  };
  attendees: { full_name: string; email: string | null }[];
};

export async function loadBooking(db: SupabaseClient, reference: string): Promise<BookingRow | null> {
  const { data, error } = await db
    .from("bookings")
    .select(
      "id, reference, status, payment_method, amount_cents, seats, contact_name, email, phone, company, vat_number, paystack_reference, hold_expires_at, emails_sent, notes, session:sessions(start_date, end_date, venue, capacity, level:course_levels(name, days, course:courses(title, slug))), attendees(full_name, email)",
    )
    .eq("reference", reference.trim().toUpperCase())
    .maybeSingle();
  if (error) throw error;
  return data as unknown as BookingRow | null;
}

export const rand = (cents: number) =>
  "R" + (cents / 100).toLocaleString("en-ZA", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).replace(/ /g, " ");

const fmtDate = (d: string) =>
  new Date(d + "T00:00:00").toLocaleDateString("en-ZA", { weekday: "short", day: "numeric", month: "long", year: "numeric" });

export function courseLine(b: BookingRow) {
  const lvl = b.session.level;
  const name = lvl.name === "Course" ? lvl.course.title : `${lvl.course.title} (${lvl.name})`;
  const dates = b.session.start_date === b.session.end_date
    ? fmtDate(b.session.start_date)
    : `${fmtDate(b.session.start_date)} to ${fmtDate(b.session.end_date)}`;
  return { name, dates };
}

// ---------------------------------------------------------------- email
type Attachment = { filename: string; content: string };
async function sendEmail(to: string[], subject: string, html: string, replyTo?: string, attachments?: Attachment[]) {
  const key = env("RESEND_API_KEY");
  if (!key) {
    console.log(`[email skipped: no RESEND_API_KEY] to=${to.join(",")} subject=${subject}`);
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: env("EMAIL_FROM", "Pilot File <info@pilotfile.co.za>"),
      to,
      subject,
      html,
      reply_to: replyTo ?? env("ADMIN_EMAIL", "info@pilotfile.co.za"),
      ...(attachments?.length ? { attachments } : {}),
    }),
  });
  if (!res.ok) console.error("Resend error", res.status, await res.text());
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

function layout(title: string, body: string) {
  return `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#0f172a">
  <div style="background:#0C1A38;border-bottom:4px solid #B84A12;color:#fff;padding:18px 24px;font-size:20px;font-weight:bold">Pilot File</div>
  <div style="padding:24px;border:1px solid #e2e8f0;border-top:0">
  <h2 style="margin-top:0">${esc(title)}</h2>${body}
  <p style="color:#64748b;font-size:12px;margin-top:32px">Questions? Reply to this email or call ${esc(env("CONTACT_PHONE", "064 016 3656"))}.<br/>
  Training delivered by Focus Air (SACAA/1174/ATO).</p></div></div>`;
}

function summaryTable(b: BookingRow) {
  const { name, dates } = courseLine(b);
  const rows = [
    ["Reference", b.reference],
    ["Course", name],
    ["Dates", dates],
    ["Venue", b.session.venue],
    ["Attendees", b.attendees.map((a) => a.full_name).join(", ")],
    ["Total", rand(b.amount_cents) + " incl. VAT"],
  ];
  return `<table style="border-collapse:collapse;width:100%">${
    rows.map(([k, v]) =>
      `<tr><td style="padding:6px 8px;color:#64748b;width:110px">${k}</td><td style="padding:6px 8px">${esc(String(v))}</td></tr>`
    ).join("")
  }</table>`;
}

// Invoice number: the booking reference until the Account File bridge issues PF-#### numbers.
export function invoiceNumber(b: BookingRow) {
  return (b as BookingRow & { invoice_number?: string | null }).invoice_number || b.reference;
}

async function invoiceAttachment(b: BookingRow, paid: boolean): Promise<Attachment[]> {
  try {
    const { name, dates } = courseLine(b);
    const pdf = await buildInvoicePdf({
      number: invoiceNumber(b),
      date: new Date(),
      dueText: paid ? "Paid" : "Within 48 hours",
      paymentReference: b.reference,
      paid,
      customer: { name: b.contact_name, company: b.company, vat: b.vat_number, email: b.email, phone: b.phone },
      lines: [{
        description: name,
        detail: `${dates} · ${b.session.venue} · Attendee${b.attendees.length > 1 ? "s" : ""}: ${b.attendees.map((a) => a.full_name).join(", ")}`,
        qty: b.seats,
        unitInclCents: Math.round(b.amount_cents / Math.max(1, b.seats)),
      }],
    });
    return [{ filename: `Pilot File invoice ${invoiceNumber(b)}.pdf`, content: bytesToBase64(pdf) }];
  } catch (e) {
    console.error("invoice pdf failed", e);
    return [];
  }
}

const bankHtml = () =>
  `<table style="border-collapse:collapse">${BANK.map(([k, v]) => `<tr><td style="padding:3px 12px 3px 0;color:#64748b">${k}</td><td style="padding:3px 0"><b>${esc(v)}</b></td></tr>`).join("")}</table>`;

async function markEmail(db: SupabaseClient, b: BookingRow, key: string) {
  b.emails_sent = [...b.emails_sent, key];
  await db.from("bookings").update({ emails_sent: b.emails_sent }).eq("id", b.id);
}

export async function sendConfirmation(db: SupabaseClient, b: BookingRow) {
  if (b.emails_sent.includes("confirmed")) return;
  const site = env("SITE_URL", "https://pilotfile.co.za");
  await sendEmail(
    [b.email],
    `Booking confirmed: ${courseLine(b).name} (${b.reference})`,
    layout("You're booked", `<p>Hi ${esc(b.contact_name)}, thanks for booking. Your payment is received and your seat${b.seats > 1 ? "s are" : " is"} confirmed.</p>
      ${summaryTable(b)}
      <p><b>Start time:</b> 08:30 on day one. Bring your ID, closed shoes, a hat, sunscreen and water.</p>
      <p>Your tax invoice is attached.</p>
      <p>Create a free Pilot File account with this email address to see your booking, download the course notes and keep your free drone logbook: <a href="${site}/signup">${site}/signup</a></p>`),
    undefined,
    await invoiceAttachment(b, true),
  );
  await sendEmail(
    [env("ADMIN_EMAIL", "info@pilotfile.co.za")],
    `New paid booking ${b.reference}: ${courseLine(b).name}`,
    layout("New paid booking", `${summaryTable(b)}<p>Contact: ${esc(b.contact_name)}, ${esc(b.email)}, ${esc(b.phone)}${b.company ? ", " + esc(b.company) : ""}</p>${b.notes ? `<p style="color:#b91c1c">${esc(b.notes)}</p>` : ""}`),
  );
  await markEmail(db, b, "confirmed");
}

export async function sendInvoiceRequest(db: SupabaseClient, b: BookingRow) {
  if (b.emails_sent.includes("invoice")) return;
  const invoice = await invoiceAttachment(b, false);
  await sendEmail(
    [b.email],
    `Your seat is held: ${courseLine(b).name} (${b.reference})`,
    layout("Your seat is held for 48 hours", `<p>Hi ${esc(b.contact_name)}, we have held your seat${b.seats > 1 ? "s" : ""} for 48 hours. Please pay by EFT using <b>${b.reference}</b> as the payment reference, and email the proof of payment to info@pilotfile.co.za.</p>
      ${summaryTable(b)}<p><b>Banking details</b></p>${bankHtml()}<p>Reference: <b>${b.reference}</b></p>
      <p>Your tax invoice from Drone Air is attached. If we do not receive payment within 48 hours the seat is released.</p>`),
    undefined,
    invoice,
  );
  await sendEmail(
    [env("ADMIN_EMAIL", "info@pilotfile.co.za")],
    `New EFT booking ${b.reference}: awaiting payment`,
    layout("New EFT booking", `${summaryTable(b)}<p>Contact: ${esc(b.contact_name)}, ${esc(b.email)}, ${esc(b.phone)}<br/>Company: ${esc(b.company ?? "-")}, VAT no: ${esc(b.vat_number ?? "-")}</p><p>Mark it paid in Admin › Bookings once the EFT arrives. The invoice sent to the client is attached.</p>`),
    b.email,
    invoice,
  );
  await markEmail(db, b, "invoice");
}

// ---------------------------------------------------------------- paystack
export async function paystack(path: string, init: RequestInit = {}) {
  const res = await fetch(`https://api.paystack.co${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${env("PAYSTACK_SECRET_KEY")}`, "Content-Type": "application/json", ...(init.headers ?? {}) },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body.status === false) throw new Error(`Paystack ${path}: ${body.message ?? res.status}`);
  return body.data;
}

/** Marks a booking paid after a verified Paystack charge. Safe to call more than once. */
export async function applySuccessfulCharge(
  db: SupabaseClient,
  b: BookingRow,
  charge: { reference: string; amount: number; currency: string; status: string },
) {
  if (charge.status !== "success") return b;
  if (charge.currency !== "ZAR" || charge.amount !== b.amount_cents) {
    await db.from("bookings").update({ notes: `Paystack amount mismatch: got ${charge.amount} ${charge.currency}` }).eq("id", b.id);
    throw new Error("Amount mismatch");
  }
  if (b.status !== "paid") {
    let notes = b.notes;
    if (b.status !== "pending" || (b.hold_expires_at && new Date(b.hold_expires_at) < new Date())) {
      notes = [notes, `Paid after the seat hold ended (was ${b.status}). Check the class is not over capacity.`].filter(Boolean).join(" ");
    }
    const { error } = await db.from("bookings")
      .update({ status: "paid", paid_at: new Date().toISOString(), paystack_reference: charge.reference, notes })
      .eq("id", b.id);
    if (error) throw error;
    b.status = "paid";
    b.notes = notes;
  }
  await sendConfirmation(db, b);
  return b;
}

// ---------------------------------------------------------------- staff requests
/** Emails a new employer request to the office and thanks the sender. Sends once per request. */
export async function notifyStaffRequest(db: SupabaseClient, id: string) {
  const { data: r } = await db.from("staff_requests").select("*").eq("id", id).maybeSingle();
  if (!r || r.emailed) return;
  const rows: [string, string][] = [
    ["Request", r.request_type], ["Company", r.company], ["Contact", `${r.contact_name}, ${r.email}, ${r.phone}`],
    ["Location", r.location ?? "-"], ["Start", r.start_date ?? "-"], ["Duration", r.duration ?? "-"],
    ["People needed", r.people_needed ? String(r.people_needed) : "-"],
  ];
  const table = `<table>${rows.map(([k, v]) => `<tr><td style="padding:4px 8px;color:#64748b">${k}</td><td style="padding:4px 8px">${esc(v)}</td></tr>`).join("")}</table>`;
  await sendEmail([env("ADMIN_EMAIL", "info@pilotfile.co.za")], `New request: ${r.request_type} from ${r.company}`,
    layout("New employer request", `${table}<p style="white-space:pre-line">${esc(r.details)}</p><p>Manage it in Admin › Requests.</p>`), r.email);
  await sendEmail([r.email], "We've received your request", layout("Thanks, we've got your request",
    `<p>Hi ${esc(r.contact_name)}, thanks for your ${esc(r.request_type.toLowerCase())} request. We'll be in touch within one working day.</p>${table}`));
  await db.from("staff_requests").update({ emailed: true }).eq("id", id);
}

// ---------------------------------------------------------------- gigs
/** Emails the gig owner about a new bid, or both sides when a bid is accepted. Each email goes once. */
export async function notifyBid(db: SupabaseClient, bidId: string, kind: "bid-placed" | "bid-accepted") {
  const { data: b } = await db.from("bids")
    .select("*, gig:gigs(id, title, status, poster:profiles(full_name, email, phone)), bidder:profiles(full_name, email, phone)")
    .eq("id", bidId).maybeSingle();
  if (!b || b.notified.includes(kind)) return;
  if (kind === "bid-accepted" && b.status !== "accepted") return;
  const site = env("SITE_URL", "https://pilotfile.co.za");
  const link = `${site}/projects/${b.gig.id}`;
  const amount = rand(b.amount_cents) + (b.includes_vat ? " incl. VAT" : " excl. VAT");
  if (kind === "bid-placed") {
    await sendEmail([b.gig.poster.email], `New bid on "${b.gig.title}": ${amount}`,
      layout("You have a new bid", `<p>${esc(b.company_name || b.bidder.full_name)} has bid <b>${amount}</b> on your job "${esc(b.gig.title)}".</p><p><a href="${link}">Compare bids and choose one</a></p>`));
  } else {
    const contact = (n: string, e: string, p: string | null) => `${esc(n)}<br/><a href="mailto:${esc(e)}">${esc(e)}</a>${p ? `<br/>${esc(p)}` : ""}`;
    await sendEmail([b.bidder.email], `Your bid on "${b.gig.title}" was accepted`,
      layout("Your bid was accepted", `<p>Contact the client to arrange the work:</p><p>${contact(b.gig.poster.full_name, b.gig.poster.email, b.gig.poster.phone)}</p><p><a href="${link}">View the job</a></p>`));
    await sendEmail([b.gig.poster.email], `You accepted a bid on "${b.gig.title}"`,
      layout("Bid accepted", `<p>You accepted ${amount} from:</p><p>${contact(b.company_name || b.bidder.full_name, b.bidder.email, b.bidder.phone)}</p><p>Operator certificate: ${esc(b.operator_certificate)}</p><p>Agree the scope, price and insurance in writing before the work starts.</p>`));
  }
  await db.from("bids").update({ notified: [...b.notified, kind] }).eq("id", bidId);
}

// ---------------------------------------------------------------- paid resources
export type PurchaseRow = {
  id: string; reference: string; email: string; amount_cents: number; status: string;
  paystack_reference: string | null; emailed: boolean; notes: string | null;
  resource: { id: string; title: string };
};

export async function loadPurchase(db: SupabaseClient, reference: string): Promise<PurchaseRow | null> {
  const { data } = await db.from("resource_purchases")
    .select("id, reference, email, amount_cents, status, paystack_reference, emailed, notes, resource:resources(id, title)")
    .eq("reference", reference).maybeSingle();
  return data as PurchaseRow | null;
}

export async function applyResourceCharge(
  db: SupabaseClient,
  p: PurchaseRow,
  charge: { reference: string; amount: number; currency: string; status: string },
) {
  if (charge.status !== "success") return p;
  if (charge.currency !== "ZAR" || charge.amount !== p.amount_cents) {
    await db.from("resource_purchases").update({ notes: `Paystack amount mismatch: got ${charge.amount} ${charge.currency}` }).eq("id", p.id);
    throw new Error("Amount mismatch");
  }
  if (p.status !== "paid") {
    const { error } = await db.from("resource_purchases")
      .update({ status: "paid", paid_at: new Date().toISOString(), paystack_reference: charge.reference })
      .eq("id", p.id);
    if (error) throw error;
    p.status = "paid";
  }
  if (!p.emailed) {
    const link = `${env("SITE_URL", "https://pilotfile.co.za")}/resources/${p.resource.id}`;
    await sendEmail([p.email], `Your Pilot File purchase: ${p.resource.title}`,
      layout("Thank you for your purchase", `<p>You now have <b>${esc(p.resource.title)}</b> in your Pilot File account.</p>
      <table style="border-collapse:collapse;width:100%"><tr><td style="padding:6px 8px;color:#64748b;width:110px">Reference</td><td style="padding:6px 8px">${esc(p.reference)}</td></tr>
      <tr><td style="padding:6px 8px;color:#64748b">Paid</td><td style="padding:6px 8px">${rand(p.amount_cents)} incl. VAT</td></tr></table>
      <p><a href="${link}">Open it now</a></p>`));
    await db.from("resource_purchases").update({ emailed: true }).eq("id", p.id);
    p.emailed = true;
  }
  return p;
}

// ---------------------------------------------------------------- buy and sell
export async function notifyEnquiry(db: SupabaseClient, enquiryId: string) {
  const { data: q } = await db.from("listing_enquiries")
    .select("*, listing:listings(id, title, seller:profiles(full_name, email)), buyer:profiles(full_name, email, phone)")
    .eq("id", enquiryId).maybeSingle();
  if (!q || q.emailed) return;
  const link = `${env("SITE_URL", "https://pilotfile.co.za")}/market/${q.listing.id}`;
  const offer = q.offer_cents != null ? `<p>Offer: <b>${rand(q.offer_cents)}</b></p>` : "";
  await sendEmail([q.listing.seller.email], `New enquiry about "${q.listing.title}"`,
    layout("Someone is interested in your item", `<p>${esc(q.buyer.full_name || "A buyer")} wrote:</p>
    <blockquote style="border-left:3px solid #e2e8f0;margin:0;padding:4px 12px">${esc(q.message)}</blockquote>${offer}
    <p>Reply to them directly: <a href="mailto:${esc(q.buyer.email)}">${esc(q.buyer.email)}</a>${q.phone ? ` or ${esc(q.phone)}` : ""}</p>
    <p><a href="${link}">View your listing</a></p>
    <p style="font-size:12px;color:#64748b">Meet in a safe public place and only hand the item over once the payment has cleared in your account.</p>`),
    q.buyer.email);
  await db.from("listing_enquiries").update({ emailed: true }).eq("id", enquiryId);
}
