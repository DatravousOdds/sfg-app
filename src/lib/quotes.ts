"use server";

import { createClient } from "@supabase/supabase-js";
import { after } from "next/server";

const services = [
  "Dedicated box trucks",
  "Dry vans",
  "Flatbeds",
  "Trailer rentals",
  "Trailer leasing",
  "Power-only moves",
  "Other / help choosing",
] as const;

export type QuoteInput = {
  name: string;
  company: string;
  email: string;
  phone: string;
  service: string;
  pickup: string;
  delivery: string;
  dates: string;
  details: string;
  companyWebsite: string;
  turnstileToken: string;
};

function clip(value: string, max: number) {
  return value.trim().slice(0, max);
}

export async function saveQuote(input: QuoteInput): Promise<{ saved: boolean }> {
  if (input.companyWebsite.trim()) return { saved: false };

  const name = clip(input.name, 100);
  const email = clip(input.email, 254);
  const details = clip(input.details, 2000);
  const service = input.service;
  if (!name || !email || !details || !services.includes(service as (typeof services)[number])) {
    return { saved: false };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { saved: false };
  if (!(await passedTurnstile(input.turnstileToken))) return { saved: false };

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY;
  if (!url || !key) {
    console.error("Quote not saved: SUPABASE_URL / SUPABASE_ANON_KEY are not set.");
    return { saved: false };
  }

  try {
    const supabase = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const quote = {
      name,
      company: clip(input.company, 140) || null,
      email,
      phone: clip(input.phone, 40) || null,
      service,
      pickup: clip(input.pickup, 160) || null,
      delivery: clip(input.delivery, 160) || null,
      dates: clip(input.dates, 200) || null,
      details,
    };
    // A hung insert would leave the visitor on "Sending…" with no email-draft fallback.
    const { error } = await supabase
      .from("quote_requests")
      .insert(quote)
      .abortSignal(AbortSignal.timeout(8000));
    if (error) {
      console.error("Quote not saved:", error.message);
      return { saved: false };
    }
    after(() => emailOwner(quote));
    return { saved: true };
  } catch (error) {
    console.error("Quote not saved:", error);
    return { saved: false };
  }
}

// Fails closed: without the secret, every visitor gets the email-draft fallback.
async function passedTurnstile(token: string) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  const hostnames = process.env.TURNSTILE_HOSTNAMES;
  if (!secret || !hostnames) {
    console.error("Quote not saved: TURNSTILE_SECRET_KEY / TURNSTILE_HOSTNAMES are not set.");
    return false;
  }
  if (!token) return false;

  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ secret, response: token }),
      signal: AbortSignal.timeout(8000),
    });
    const result = await res.json();
    // A token minted on a development host (localhost) must not pass in production.
    const passed =
      result.success === true && hostnames.split(",").map((host) => host.trim()).includes(result.hostname);
    if (!passed) console.error("Quote not saved: spam check failed:", result["error-codes"], result.hostname);
    return passed;
  } catch (error) {
    console.error("Quote not saved: spam check errored:", error);
    return false;
  }
}

type SavedQuote = {
  name: string;
  company: string | null;
  email: string;
  phone: string | null;
  service: string;
  pickup: string | null;
  delivery: string | null;
  dates: string | null;
  details: string;
};

// The quote is already saved, so a failed email is logged, never shown to the visitor.
async function emailOwner(quote: SavedQuote) {
  const key = process.env.SHIPSFG_RESEND_API_KEY;
  const to = process.env.OWNER_EMAIL;
  if (!key || !to) {
    console.error("Quote email not sent: SHIPSFG_RESEND_API_KEY / OWNER_EMAIL are not set.");
    return;
  }

  const text = [
    `Name: ${quote.name}`,
    `Company: ${quote.company ?? "-"}`,
    `Email: ${quote.email}`,
    `Phone: ${quote.phone ?? "-"}`,
    `Service: ${quote.service}`,
    `Pickup or rental location: ${quote.pickup ?? "-"}`,
    `Delivery location: ${quote.delivery ?? "-"}`,
    `Preferred dates or rental term: ${quote.dates ?? "-"}`,
    "",
    "Details:",
    quote.details,
  ].join("\n");

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      signal: AbortSignal.timeout(10000),
      body: JSON.stringify({
        from: "Strategic Freight Group <quotes@shipsfg.com>",
        to,
        reply_to: quote.email,
        subject: `New quote request: ${quote.service} - ${quote.name}`.replace(/\s+/g, " "),
        text,
      }),
    });
    if (!res.ok) console.error("Quote email not sent:", res.status, await res.text());
  } catch (error) {
    console.error("Quote email not sent:", error);
  }
}
