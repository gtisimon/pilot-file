// payments: starts a Paystack checkout, checks a payment, sends EFT hold emails, lets admin confirm EFT payments,
// and emails new employer staff/job requests to the office.
// Body: { action: "start" | "verify" | "admin-mark-paid", reference: string, callback_url?: string }
//    or { action: "staff-request", request_id: string }
import {
  adminClient, applySuccessfulCharge, cors, env, json, loadBooking, notifyBid, notifyStaffRequest, paystack, sendConfirmation, sendInvoiceRequest,
} from "../_shared/booking.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);

  try {
    const { action, reference, callback_url, request_id, bid_id } = await req.json();
    const db = adminClient();

    if (action === "bid-placed" || action === "bid-accepted") {
      if (typeof bid_id !== "string") return json({ error: "bid_id is required" }, 400);
      await notifyBid(db, bid_id, action);
      return json({ ok: true });
    }

    if (action === "staff-request") {
      if (typeof request_id !== "string") return json({ error: "request_id is required" }, 400);
      await notifyStaffRequest(db, request_id);
      return json({ ok: true });
    }

    if (typeof reference !== "string" || !reference) return json({ error: "reference is required" }, 400);
    const b = await loadBooking(db, reference);
    if (!b) return json({ error: "Booking not found" }, 404);

    if (action === "start") {
      if (b.payment_method === "invoice") {
        await sendInvoiceRequest(db, b);
        return json({ status: b.status });
      }
      if (b.status === "paid") return json({ status: "paid" });
      if (b.status !== "pending" || (b.hold_expires_at && new Date(b.hold_expires_at) < new Date())) {
        return json({ error: "This booking hold has expired. Please book again." }, 409);
      }
      const site = env("SITE_URL", "https://pilotfile.co.za");
      // Only allow callbacks to our own site or the mobile app scheme.
      const cb = typeof callback_url === "string" &&
          (callback_url.startsWith(site) || callback_url.startsWith("http://localhost") || callback_url.startsWith("capacitor://"))
        ? callback_url
        : `${site}/booking/${b.reference}`;
      const psRef = `${b.reference}_${Date.now().toString(36)}`;
      const data = await paystack("/transaction/initialize", {
        method: "POST",
        body: JSON.stringify({
          email: b.email,
          amount: b.amount_cents,
          currency: "ZAR",
          reference: psRef,
          callback_url: cb,
          metadata: {
            booking_reference: b.reference,
            custom_fields: [
              { display_name: "Booking", variable_name: "booking", value: b.reference },
              { display_name: "Course", variable_name: "course", value: b.session.level.course.title },
            ],
          },
        }),
      });
      await db.from("bookings").update({ paystack_reference: psRef }).eq("id", b.id);
      return json({ authorization_url: data.authorization_url, access_code: data.access_code });
    }

    if (action === "verify") {
      if (b.status === "paid" || !b.paystack_reference) return json({ status: b.status });
      const charge = await paystack(`/transaction/verify/${encodeURIComponent(b.paystack_reference)}`);
      const updated = await applySuccessfulCharge(db, b, charge);
      return json({ status: updated.status, gateway_status: charge.status });
    }

    if (action === "admin-mark-paid") {
      const auth = req.headers.get("Authorization") ?? "";
      const userClient = createClient(env("SUPABASE_URL"), env("SUPABASE_ANON_KEY"), {
        global: { headers: { Authorization: auth } },
      });
      const { data: isAdmin } = await userClient.rpc("is_admin");
      if (!isAdmin) return json({ error: "Admins only" }, 403);
      if (b.status !== "paid") {
        await db.from("bookings").update({ status: "paid", paid_at: new Date().toISOString() }).eq("id", b.id);
        b.status = "paid";
      }
      await sendConfirmation(db, b);
      return json({ status: "paid" });
    }

    return json({ error: "Unknown action" }, 400);
  } catch (e) {
    console.error(e);
    return json({ error: e instanceof Error ? e.message : "Something went wrong" }, 500);
  }
});
