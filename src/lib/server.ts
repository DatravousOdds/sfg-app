// Credentials for the site's two outside services. Never add "use server" here: every export
// would become a public endpoint, and sendAlert would let anyone send mail as shipsfg.com.
import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Supabase with the SECRET key (service_role, bypasses RLS): the only way the site reaches
 * Supabase. anon and authenticated have no access to the form tables or the résumé bucket
 * (see supabase/schema.sql), so the server actions own all validation.
 * Returns null, after logging, when the env is unset. Callers treat null as "not saved".
 */
export function adminClient(): SupabaseClient | null {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) {
    console.error("Supabase not configured: set SUPABASE_URL and SUPABASE_SECRET_KEY.");
    return null;
  }
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    // Default timeout for calls that take no signal (createSignedUploadUrl, remove): a hung call
    // would leave the visitor on "Sending…" with no email-draft fallback. Explicit signals win.
    global: { fetch: (input, init) => fetch(input, { ...init, signal: init?.signal ?? AbortSignal.timeout(15_000) }) },
  });
}

export type Alert = {
  /** Sender, such as "Strategic Freight Group Careers <careers@shipsfg.com>". */
  from: string;
  /** "<kind>: <detail>", or fixed text. Logs carry only what comes before the first colon. */
  subject: string;
  /** Recipient. Defaults to OWNER_EMAIL. */
  to?: string;
  /** Where replies go. Defaults to OWNER_EMAIL. A visitor's address must already match the email pattern. */
  replyTo?: string;
  /** Plain-text body. Always sent. */
  text: string;
  /** Optional HTML body. The caller must escape visitor input in it. */
  html?: string;
  idempotencyKey?: string;
  attachment?: { filename: string; content: Uint8Array };
};

/**
 * Sends an email through Resend's REST API: a new-submission alert to OWNER_EMAIL, or with `to`, a note to a visitor.
 * Never throws: a saved submission stays a success for the visitor even when the alert fails,
 * so every failure (env unset, timeout, non-2xx) is logged and swallowed here. Resolves to
 * whether Resend accepted it.
 */
export async function sendAlert({ from, to, subject, replyTo, text, html, attachment, idempotencyKey }: Alert): Promise<boolean> {
  const kind = subject.split(":")[0];
  const key = process.env.SHIPSFG_RESEND_API_KEY;
  const owner = process.env.OWNER_EMAIL;
  if (!key || !(to ?? owner)) {
    console.error(`${kind} email not sent: set SHIPSFG_RESEND_API_KEY and OWNER_EMAIL.`);
    return false;
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        ...(idempotencyKey && { "Idempotency-Key": idempotencyKey }),
      },
      body: JSON.stringify({
        from,
        to: to ?? owner,
        reply_to: replyTo ?? owner,
        subject: subject.replace(/\s+/g, " ").trim(),
        text,
        html,
        attachments: attachment && [
          { filename: attachment.filename, content: Buffer.from(attachment.content).toString("base64") },
        ],
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) console.error(`${kind} email not sent:`, res.status, await res.text());
    return res.ok;
  } catch (error) {
    console.error(`${kind} email not sent:`, error);
    return false;
  }
}

/**
 * Cloudflare Turnstile check for a form submission. Each token passes once.
 * Fails closed: without TURNSTILE_SECRET_KEY and TURNSTILE_HOSTNAMES nothing passes.
 */
export async function passedSpamCheck(token: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  const hostnames = process.env.TURNSTILE_HOSTNAMES;
  if (!secret || !hostnames) {
    console.error("Spam check not run: set TURNSTILE_SECRET_KEY and TURNSTILE_HOSTNAMES.");
    return false;
  }
  if (!token) {
    console.error("Spam check failed: the browser sent no token.");
    return false;
  }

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
    if (!passed) console.error("Spam check failed:", result["error-codes"], result.hostname);
    return passed;
  } catch (error) {
    console.error("Spam check errored:", error);
    return false;
  }
}
