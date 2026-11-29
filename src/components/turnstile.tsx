"use client";

import Script from "next/script";
import { useEffect, useRef } from "react";

type TurnstileOptions = { sitekey: string; appearance: "interaction-only"; theme: "light" };

declare global {
  interface Window {
    turnstile?: {
      render(container: Element, options: TurnstileOptions): string;
      reset(container: Element): void;
      remove(container: Element): void;
    };
  }
}

const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

/** Cloudflare's spam check. Shown only when Cloudflare wants an interaction; nothing without a site key. */
export function Turnstile() {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = box.current;
    // The script only renders boxes that exist when it loads. Render one mounted later,
    // such as the form that comes back after "Send another application".
    if (siteKey && container && window.turnstile && !container.childElementCount) {
      window.turnstile.render(container, { sitekey: siteKey, appearance: "interaction-only", theme: "light" });
    }
    return () => {
      if (container?.childElementCount) window.turnstile?.remove(container);
    };
  }, []);

  if (!siteKey) return null;
  return (
    <>
      <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" />
      <div ref={box} className="cf-turnstile" data-sitekey={siteKey} data-appearance="interaction-only" data-theme="light" />
    </>
  );
}

/**
 * Returns this form's spam-check token, waiting up to 10 s for one, and starts a fresh check for
 * the next submission, since each token passes once. "" when there's none; the server then
 * refuses and the visitor gets the email draft, so a blocked widget is never a dead end.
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
