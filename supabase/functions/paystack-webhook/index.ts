// paystack-webhook: Paystack calls this after a payment. The signature is checked before anything is trusted.
import { adminClient, applyResourceCharge, applySuccessfulCharge, env, loadBooking, loadPurchase, paystack } from "../_shared/booking.ts";

async function hmacSha512(key: string, body: string) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(key), { name: "HMAC", hash: "SHA-512" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(body));
  return [...new Uint8Array(sig)].map((x) => x.toString(16).padStart(2, "0")).join("");
}

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("POST only", { status: 405 });
  const raw = await req.text();
  const expected = await hmacSha512(env("PAYSTACK_SECRET_KEY"), raw);
  if (!safeEqual(expected, req.headers.get("x-paystack-signature") ?? "")) {
    return new Response("bad signature", { status: 401 });
  }

  const event = JSON.parse(raw);
  if (event.event !== "charge.success") return new Response("ignored", { status: 200 });

  try {
    const psRef: string = event.data?.reference ?? "";
    const db0 = adminClient();
    const purchaseRef = event.data?.metadata?.purchase_reference ?? (psRef.startsWith("PR-") ? psRef.split("_")[0] : null);
    if (purchaseRef) {
      const p = await loadPurchase(db0, purchaseRef);
      if (!p) return new Response("unknown purchase", { status: 200 });
      const charge = await paystack(`/transaction/verify/${encodeURIComponent(psRef)}`);
      await applyResourceCharge(db0, p, charge);
      return new Response("ok", { status: 200 });
    }
    const bookingRef = event.data?.metadata?.booking_reference ?? psRef.split("_")[0];
    const db = adminClient();
    const b = await loadBooking(db, bookingRef);
    if (!b) return new Response("unknown booking", { status: 200 });
    // Re-verify with Paystack rather than trusting the payload alone.
    const charge = await paystack(`/transaction/verify/${encodeURIComponent(psRef)}`);
    await applySuccessfulCharge(db, b, charge);
    return new Response("ok", { status: 200 });
  } catch (e) {
    console.error(e);
    return new Response("error", { status: 500 });
  }
});
