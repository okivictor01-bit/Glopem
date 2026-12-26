import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

// Cloudflare Pages needs the Edge Runtime, which has no Node "crypto".
// The signature check uses Web Crypto (crypto.subtle) instead.
export const runtime = "edge";

// Paystack sends events (e.g. charge.success) to this endpoint.
// Dashboard URL: https://glopem.org/api/paystack-webhook
// NEVER trust this payload without verifying the signature below.

async function verifySignature(rawBody: string, signature: string | null, secret: string) {
  if (!signature) return false;

  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-512" },
    false,
    ["sign"]
  );

  const signatureBuffer = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(rawBody)
  );

  const expectedSignature = Array.from(new Uint8Array(signatureBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

  return expectedSignature === signature;
}

export async function POST(req: NextRequest) {
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret) {
    return NextResponse.json({ error: "Server not configured" }, { status: 500 });
  }

  const rawBody = await req.text();
  const signature = req.headers.get("x-paystack-signature");

  if (!(await verifySignature(rawBody, signature, secret))) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  const event = JSON.parse(rawBody);

  if (event.event === "charge.success") {
    const reference: string | undefined = event.data?.reference;
    if (!reference) return NextResponse.json({ received: true });

    // Second safeguard: ask Paystack directly. All values we store come from
    // this verified response, never from the browser.
    let verified: any;
    try {
      const verifyRes = await fetch(
        `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
        { headers: { Authorization: `Bearer ${secret}` } }
      );
      if (!verifyRes.ok) {
        return NextResponse.json({ error: "Verify failed" }, { status: 500 });
      }
      verified = (await verifyRes.json()).data;
    } catch {
      // Network problem: return an error so Paystack retries later.
      return NextResponse.json({ error: "Verify unreachable" }, { status: 500 });
    }

    const { data: existing } = await supabaseAdmin
      .from("donations")
      .select("paystack_reference")
      .eq("paystack_reference", reference)
      .maybeSingle();

    if (verified?.status === "success" && verified?.currency === "NGN") {
      const paidAmount = Number(verified.amount) / 100;

      if (existing) {
        const { error } = await supabaseAdmin
          .from("donations")
          .update({ status: "success", amount: paidAmount })
          .eq("paystack_reference", reference);
        if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      } else {
        // The browser never saved a pending row: create the record here.
        const { error } = await supabaseAdmin.from("donations").insert({
          donor_name: verified.metadata?.donor_name || null,
          donor_email: verified.customer?.email ?? null,
          category: verified.metadata?.category ?? "Offering",
          amount: paidAmount,
          paystack_reference: reference,
          status: "success",
        });
        if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      }
    } else if (existing && verified?.status && verified.status !== "success") {
      await supabaseAdmin
        .from("donations")
        .update({ status: "failed" })
        .eq("paystack_reference", reference);
    }
  }

  // Respond 200 so Paystack doesn't retry unnecessarily.
  return NextResponse.json({ received: true });
}
