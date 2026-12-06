"use server";

import { after } from "next/server";
import { quoteConfirmation, quoteEmail } from "./quote-email.ts";
import { EMAIL } from "./application-rules.ts";
import { adminClient, passedSpamCheck, sendAlert } from "./server.ts";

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
  if (input.companyWebsite.trim()) {
    console.error("Quote not saved: hidden spam field was filled.");
    return { saved: false };
  }

  const name = clip(input.name, 100);
  const email = clip(input.email, 254);
  const details = clip(input.details, 2000);
  const service = input.service;
  if (!name || !email || !details || !services.includes(service as (typeof services)[number])) {
    console.error("Quote not saved: a required field is missing or invalid.");
    return { saved: false };
  }
  if (!EMAIL.test(email)) {
    console.error("Quote not saved: email address failed the server's check.");
    return { saved: false };
  }
  if (!(await passedSpamCheck(input.turnstileToken))) return { saved: false };

  try {
    // Secret key: public write access to quote_requests is removed (supabase/schema.sql).
    const supabase = adminClient();
    if (!supabase) return { saved: false };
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
    const from = "Strategic Freight Group <quotes@shipsfg.com>";
    after(() =>
      Promise.all([
        sendAlert({ from, replyTo: quote.email, ...quoteEmail(quote) }),
        // The public inbox, not OWNER_EMAIL, which may be private: anyone can get this email.
        sendAlert({ from, to: quote.email, replyTo: "info@shipsfg.com", ...quoteConfirmation(quote) }),
      ]),
    );
    return { saved: true };
  } catch (error) {
    console.error("Quote not saved:", error);
    return { saved: false };
  }
}
