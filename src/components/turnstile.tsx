"use client";

import Script from "next/script";

declare global {
  interface Window {
    turnstile?: { reset(container: Element): void };
  }
}

const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

/** Cloudflare's spam check. Shown only when Cloudflare wants an interaction; nothing without a site key. */
export function Turnstile() {
  if (!siteKey) return null;
  return (
    <>
      <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" />
      <div className="cf-turnstile" data-sitekey={siteKey} data-appearance="interaction-only" />
    </>
  );
}

/**
 * Returns this form's spam-check token, waiting up to 10 s for one, and starts a fresh check,
 * since each token passes once. "" when there's none; the server then refuses and the visitor
 * gets the email draft, so a blocked widget is never a dead end.
 */
export async function takeToken(form: HTMLFormElement): Promise<string> {
  const box = form.querySelector(".cf-turnstile");
  if (!box) return "";
  const field = () => box.querySelector<HTMLInputElement>('[name="cf-turnstile-response"]');
  for (let waited = 0; !field()?.value && waited < 10_000; waited += 250) {
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  const token = field()?.value ?? "";
  const spent = field();
  if (spent) spent.value = "";
  try {
    // Scoped to this form's widget: with no argument Turnstile resets the last widget on the page.
    window.turnstile?.reset(box);
  } catch {
    // Throws when the script never rendered the widget.
  }
  return token;
}
