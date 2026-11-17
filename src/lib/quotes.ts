"use server";

import { createClient } from "@supabase/supabase-js";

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

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY;
  if (!url || !key) return { saved: false };

  try {
    const supabase = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { error } = await supabase.from("quote_requests").insert({
      name,
      company: clip(input.company, 140) || null,
      email,
      phone: clip(input.phone, 40) || null,
      service,
      pickup: clip(input.pickup, 160) || null,
      delivery: clip(input.delivery, 160) || null,
      dates: clip(input.dates, 200) || null,
      details,
    });
    return { saved: !error };
  } catch {
    return { saved: false };
  }
}
