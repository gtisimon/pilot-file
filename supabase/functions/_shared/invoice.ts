// Builds the PDF tax invoice attached to booking emails. Drone Air is the invoicing company (VAT registered).
import { PDFDocument, rgb, StandardFonts, type PDFFont, type PDFPage } from "npm:pdf-lib@1.17.1";
import { LOGO_ON_DARK_PNG_B64 } from "./logo.ts";

export const ISSUER = {
  name: "Drone Air",
  reg: "2008/034245/23",
  vat: "4030286993",
  address: ["Sandra Place", "Gillitts", "3610"],
  phone: "064 016 3656",
  email: "info@pilotfile.co.za",
  web: "pilotfile.co.za",
};

export const BANK = [
  ["Bank", "FNB Hillcrest"],
  ["Account name", "Drone Air"],
  ["Account number", "62816786042"],
  ["Branch code", "223726"],
] as const;

export type InvoiceLine = { description: string; detail?: string; qty: number; unitInclCents: number };
export type InvoiceData = {
  number: string;
  date: Date;
  dueText: string;
  paymentReference: string;
  paid: boolean;
  customer: { name: string; company?: string | null; vat?: string | null; email: string; phone?: string | null };
  lines: InvoiceLine[];
};

const NAVY = rgb(12 / 255, 26 / 255, 56 / 255);
const RUST = rgb(184 / 255, 74 / 255, 18 / 255);
const INK = rgb(15 / 255, 23 / 255, 42 / 255);
const MUTED = rgb(100 / 255, 116 / 255, 139 / 255);
const LINE = rgb(226 / 255, 232 / 255, 240 / 255);
const SOFT = rgb(244 / 255, 246 / 255, 250 / 255);

const money = (cents: number) =>
  "R " + (cents / 100).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
const fmtDate = (d: Date) => d.toLocaleDateString("en-ZA", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Johannesburg" });

function b64ToBytes(b64: string) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

// WinAnsi fonts can't draw every character; keep text printable.
const clean = (s: string) => s.replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"').replace(/[\u2013\u2014]/g, "-").replace(/[^\x20-\x7E\u00A0-\u00FF]/g, "");

function wrap(text: string, font: PDFFont, size: number, width: number) {
  const words = clean(text).split(/\s+/);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const t = cur ? cur + " " + w : w;
    if (font.widthOfTextAtSize(t, size) > width && cur) { lines.push(cur); cur = w; } else cur = t;
  }
  if (cur) lines.push(cur);
  return lines;
}

export async function buildInvoicePdf(inv: InvoiceData): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.setTitle(`Tax invoice ${inv.number}`);
  pdf.setAuthor(ISSUER.name);
  pdf.setCreator("Pilot File");
  const page: PDFPage = pdf.addPage([595.28, 841.89]); // A4
  const { width: W, height: H } = page.getSize();
  const reg = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const logo = await pdf.embedPng(b64ToBytes(LOGO_ON_DARK_PNG_B64)).catch(() => null);
  const M = 48;
  const text = (s: string, x: number, y: number, o: { size?: number; font?: PDFFont; color?: ReturnType<typeof rgb>; right?: boolean } = {}) => {
    const size = o.size ?? 10, font = o.font ?? reg, t = clean(s);
    const xx = o.right ? x - font.widthOfTextAtSize(t, size) : x;
    page.drawText(t, { x: xx, y, size, font, color: o.color ?? INK });
  };

  // Header band
  page.drawRectangle({ x: 0, y: H - 118, width: W, height: 118, color: NAVY });
  page.drawRectangle({ x: 0, y: H - 123, width: W, height: 5, color: RUST });
  if (logo) page.drawImage(logo, { x: M - 10, y: H - 88, width: 58 * (logo.width / logo.height), height: 58 });
  else page.drawText("PILOT FILE", { x: M, y: H - 68, size: 24, font: bold, color: rgb(1, 1, 1) });
  text(inv.paid ? "TAX INVOICE  ·  PAID" : "TAX INVOICE", W - M, H - 52, { size: 18, font: bold, color: rgb(1, 1, 1), right: true });
  text(inv.number, W - M, H - 72, { size: 11, color: rgb(0.85, 0.88, 0.94), right: true });

  // Issuer and invoice meta
  let y = H - 160;
  text("FROM", M, y, { size: 8, font: bold, color: MUTED });
  text("BILL TO", 230, y, { size: 8, font: bold, color: MUTED });
  y -= 15;
  const from = [ISSUER.name, `Reg ${ISSUER.reg}`, `VAT ${ISSUER.vat}`, ...ISSUER.address, ISSUER.phone, ISSUER.email];
  from.forEach((l, i) => text(l, M, y - i * 13, { font: i === 0 ? bold : reg, size: i === 0 ? 11 : 9.5 }));
  const c = inv.customer;
  const to = [c.company || c.name, ...(c.company ? [`Attn: ${c.name}`] : []), ...(c.vat ? [`VAT ${c.vat}`] : []), c.email, ...(c.phone ? [c.phone] : [])];
  to.forEach((l, i) => text(l, 230, y - i * 13, { font: i === 0 ? bold : reg, size: i === 0 ? 11 : 9.5 }));
  const meta: [string, string][] = [["Invoice no.", inv.number], ["Date", fmtDate(inv.date)], ["Payment ref.", inv.paymentReference], ["Due", inv.dueText]];
  meta.forEach(([k, v], i) => {
    text(k, 410, y - i * 15, { size: 9, color: MUTED });
    text(v, W - M, y - i * 15, { size: 9.5, font: bold, right: true });
  });

  // Line items
  y = y - Math.max(from.length, to.length) * 13 - 26;
  const cols = { desc: M + 10, qty: 360, unit: 450, amt: W - M - 10 };
  page.drawRectangle({ x: M, y: y - 8, width: W - 2 * M, height: 24, color: NAVY });
  text("DESCRIPTION", cols.desc, y, { size: 8.5, font: bold, color: rgb(1, 1, 1) });
  text("QTY", cols.qty, y, { size: 8.5, font: bold, color: rgb(1, 1, 1), right: true });
  text("UNIT (INCL.)", cols.unit, y, { size: 8.5, font: bold, color: rgb(1, 1, 1), right: true });
  text("AMOUNT", cols.amt, y, { size: 8.5, font: bold, color: rgb(1, 1, 1), right: true });
  y -= 30;
  let total = 0;
  inv.lines.forEach((ln, idx) => {
    const amt = ln.qty * ln.unitInclCents;
    total += amt;
    const desc = wrap(ln.description, bold, 10, 260);
    const det = ln.detail ? wrap(ln.detail, reg, 8.5, 260) : [];
    const h = desc.length * 13 + det.length * 11 + 14;
    if (idx % 2 === 1) page.drawRectangle({ x: M, y: y - h + 16, width: W - 2 * M, height: h, color: SOFT });
    desc.forEach((d, i) => text(d, cols.desc, y - i * 13, { font: bold }));
    det.forEach((d, i) => text(d, cols.desc, y - desc.length * 13 - i * 11 + 1, { size: 8.5, color: MUTED }));
    text(String(ln.qty), cols.qty, y, { right: true });
    text(money(ln.unitInclCents), cols.unit, y, { right: true });
    text(money(amt), cols.amt, y, { right: true });
    y -= h;
  });
  page.drawLine({ start: { x: M, y: y + 8 }, end: { x: W - M, y: y + 8 }, thickness: 1, color: LINE });

  // Totals (amounts are VAT inclusive at 15%)
  const excl = Math.round(total / 1.15);
  const vat = total - excl;
  y -= 12;
  const tot: [string, string, boolean][] = [["Subtotal (excl. VAT)", money(excl), false], ["VAT 15%", money(vat), false], ["Total (incl. VAT)", money(total), true]];
  tot.forEach(([k, v, strong], i) => {
    const yy = y - i * 18;
    if (strong) page.drawRectangle({ x: 330, y: yy - 7, width: W - M - 330, height: 22, color: RUST });
    const col = strong ? rgb(1, 1, 1) : INK;
    text(k, 340, yy, { size: strong ? 10.5 : 9.5, font: strong ? bold : reg, color: strong ? col : MUTED });
    text(v, cols.amt, yy, { size: strong ? 11 : 9.5, font: strong ? bold : reg, color: col, right: true });
  });
  if (inv.paid) text("Paid in full. Thank you.", 340, y - 3 * 18 - 4, { size: 9, font: bold, color: RUST });

  // Banking details
  y = y - 3 * 18 - 40;
  const boxH = 30 + BANK.length * 15 + 34;
  page.drawRectangle({ x: M, y: y - boxH + 14, width: W - 2 * M, height: boxH, color: SOFT, borderColor: LINE, borderWidth: 1 });
  page.drawRectangle({ x: M, y: y - boxH + 14, width: 4, height: boxH, color: RUST });
  text("BANKING DETAILS FOR EFT", M + 18, y - 4, { size: 9, font: bold, color: NAVY });
  BANK.forEach(([k, v], i) => {
    text(k, M + 18, y - 24 - i * 15, { size: 9.5, color: MUTED });
    text(v, M + 130, y - 24 - i * 15, { size: 9.5, font: bold });
  });
  text("Reference", M + 18, y - 24 - BANK.length * 15, { size: 9.5, color: MUTED });
  text(inv.paymentReference, M + 130, y - 24 - BANK.length * 15, { size: 9.5, font: bold, color: RUST });
  const note = inv.paid ? "" : "Please use the reference above and email proof of payment to info@pilotfile.co.za. Seats are held for 48 hours.";
  if (note) text(note, M + 18, y - 24 - (BANK.length + 1) * 15 - 4, { size: 8.5, color: MUTED });

  // Footer
  page.drawLine({ start: { x: M, y: 70 }, end: { x: W - M, y: 70 }, thickness: 1, color: LINE });
  const foot = `${ISSUER.name}  ·  Reg ${ISSUER.reg}  ·  VAT ${ISSUER.vat}  ·  ${ISSUER.web}  ·  ${ISSUER.phone}`;
  text(foot, W / 2 - reg.widthOfTextAtSize(clean(foot), 8) / 2, 54, { size: 8, color: MUTED });
  text("Training delivered by Focus Air (SACAA/1174/ATO).", W / 2 - reg.widthOfTextAtSize("Training delivered by Focus Air (SACAA/1174/ATO).", 8) / 2, 42, { size: 8, color: MUTED });

  return await pdf.save();
}

export function bytesToBase64(bytes: Uint8Array) {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
