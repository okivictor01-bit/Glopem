"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import churchConfig from "@/church.config";

declare global {
  interface Window {
    PaystackPop: any;
  }
}

export default function GiveButton() {
  const [category, setCategory] = useState(churchConfig.givingCategories[0]);
  const [amount, setAmount] = useState("");
  const [email, setEmail] = useState("");
  const [donorName, setDonorName] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function loadPaystackScript(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (window.PaystackPop) return resolve();
      const script = document.createElement("script");
      script.src = "https://js.paystack.co/v1/inline.js";
      script.onload = () => resolve();
      script.onerror = () => reject(new Error("Could not load Paystack."));
      document.body.appendChild(script);
    });
  }

  async function handleGive(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");

    const value = parseFloat(amount);
    if (!email || !value || value < 100) {
      setError("Please enter your email and an amount of at least ₦100.");
      return;
    }

    const publicKey = process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY;
    if (!publicKey) {
      setError(
        "Online giving isn't available right now. Please contact us on WhatsApp."
      );
      return;
    }

    // Optional: sends every payment to the Paystack split group (SPL_...).
    const splitCode = process.env.NEXT_PUBLIC_PAYSTACK_SPLIT_CODE;

    setBusy(true);
    try {
      await loadPaystackScript();

      const amountKobo = Math.round(value * 100);
      const reference = `give_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

      // Record a pending donation before opening checkout. If this insert
      // fails, payment still works: the webhook creates the record itself.
      const { error: insertError } = await supabase.from("donations").insert({
        donor_name: donorName || null,
        donor_email: email,
        category,
        amount: value,
        paystack_reference: reference,
        status: "pending",
      });
      if (insertError) console.warn("Pending donation not saved:", insertError.message);

      const handler = window.PaystackPop.setup({
        key: publicKey,
        email,
        amount: amountKobo,
        ref: reference,
        currency: "NGN",
        ...(splitCode ? { split_code: splitCode } : {}),
        metadata: { category, donor_name: donorName },
        callback: function () {
          // Do NOT mark the donation successful here — this callback can be
          // spoofed. The webhook (server-side) is the source of truth.
          setMessage("Thank you! Your gift is being confirmed. God bless you.");
          setAmount("");
          setDonorName("");
          setBusy(false);
        },
        onClose: function () {
          setBusy(false);
        },
      });

      handler.openIframe();
    } catch (err: any) {
      setError(err?.message ?? "Something went wrong. Please try again.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleGive} className="grid gap-3 max-w-sm">
      <select
        className="border rounded px-3 py-2"
        value={category}
        onChange={(e) => setCategory(e.target.value)}
      >
        {churchConfig.givingCategories.map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
      </select>

      <input
        className="border rounded px-3 py-2"
        placeholder="Full name (optional)"
        value={donorName}
        onChange={(e) => setDonorName(e.target.value)}
      />
      <input
        className="border rounded px-3 py-2"
        placeholder="Email"
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
      />
      <input
        className="border rounded px-3 py-2"
        placeholder="Amount (₦)"
        type="number"
        min="100"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        required
      />

      {error && <p className="text-sm text-red-600">{error}</p>}
      {message && <p className="text-sm text-green-700">{message}</p>}

      <button
        type="submit"
        disabled={busy}
        className="rounded px-4 py-2.5 font-semibold disabled:opacity-60"
        style={{
          backgroundColor: churchConfig.theme.secondaryColor,
          color: "#15213F",
        }}
      >
        {busy ? "Please wait…" : `Give ₦${amount || "0"}`}
      </button>
    </form>
  );
}
