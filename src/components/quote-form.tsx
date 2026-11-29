"use client";

import Script from "next/script";
import { useState } from "react";
import { saveQuote } from "@/lib/quotes";

declare global {
  interface Window {
    turnstile?: { reset(): void };
  }
}

const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

const services = [
  "Dedicated box trucks",
  "Dry vans",
  "Flatbeds",
  "Trailer rentals",
  "Trailer leasing",
  "Power-only moves",
  "Other / help choosing",
];

const inbox = "info@shipsfg.com";

export function QuoteForm() {
  const [draftHref, setDraftHref] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;

    const data = new FormData(form);
    const quote = {
      name: String(data.get("name") ?? ""),
      company: String(data.get("company") ?? ""),
      email: String(data.get("email") ?? ""),
      phone: String(data.get("phone") ?? ""),
      service: String(data.get("service") ?? ""),
      pickup: String(data.get("pickup") ?? ""),
      delivery: String(data.get("delivery") ?? ""),
      dates: String(data.get("dates") ?? ""),
      details: String(data.get("details") ?? ""),
      companyWebsite: String(data.get("companyWebsite") ?? ""),
      turnstileToken: String(data.get("cf-turnstile-response") ?? ""),
    };
    setDraftHref(null);
    setSaved(false);
    // Ask once; a second try goes on to the email draft, so a blocked widget is never a dead end.
    if (turnstileSiteKey && !quote.turnstileToken && !notice) {
      setNotice("Please wait a moment for the security check to finish, then send again.");
      return;
    }

    setPending(true);
    setNotice(null);
    let stored = false;
    try {
      const result = await saveQuote(quote);
      stored = result.saved;
    } catch {
      stored = false;
    }
    setPending(false);
    setSaved(stored);
    try {
      window.turnstile?.reset(); // tokens are single-use
    } catch {
      // Throws when no widget rendered; the email-draft fallback below must still run.
    }
    if (stored) {
      form.reset();
      return;
    }

    const body = [
      "Hello Strategic Freight Group,",
      "",
      `Name: ${quote.name}`,
      `Company: ${quote.company}`,
      `Email: ${quote.email}`,
      `Phone: ${quote.phone}`,
      `Service: ${quote.service}`,
      `Pickup or rental location: ${quote.pickup}`,
      `Delivery location: ${quote.delivery}`,
      `Preferred dates or rental term: ${quote.dates}`,
      "",
      "Details:",
      quote.details,
    ].join("\r\n");

    setDraftHref(
      `mailto:${inbox}?subject=${encodeURIComponent("Quote Request - Strategic Freight Group")}&body=${encodeURIComponent(body)}`,
    );
  }

  return (
    <form className="quote-form" onSubmit={onSubmit} aria-labelledby="quote-form-title" noValidate={false}>
      <h3 id="quote-form-title">Let’s plan your next move.</h3>
      <p className="form-intro">Complete the details below and our team will follow up. Fields marked * are required.</p>
      <div className="hp" aria-hidden="true">
        <label htmlFor="company-website">Company website</label>
        <input id="company-website" name="companyWebsite" tabIndex={-1} autoComplete="off" />
      </div>
      <div className="form-grid">
        <div className="form-field">
          <label htmlFor="quote-name">Your name *</label>
          <input id="quote-name" name="name" autoComplete="name" maxLength={100} required />
        </div>
        <div className="form-field">
          <label htmlFor="quote-company">Company</label>
          <input id="quote-company" name="company" autoComplete="organization" maxLength={140} />
        </div>
        <div className="form-field">
          <label htmlFor="quote-email">Email *</label>
          <input id="quote-email" name="email" type="email" autoComplete="email" maxLength={254} required />
        </div>
        <div className="form-field">
          <label htmlFor="quote-phone">Phone</label>
          <input id="quote-phone" name="phone" type="tel" autoComplete="tel" maxLength={40} />
        </div>
        <div className="form-field form-wide">
          <label htmlFor="quote-service">Service needed *</label>
          <select id="quote-service" name="service" required defaultValue="">
            <option value="">Select a service</option>
            {services.map((service) => (
              <option key={service}>{service}</option>
            ))}
          </select>
        </div>
        <div className="form-field">
          <label htmlFor="quote-pickup">Pickup or rental location</label>
          <input id="quote-pickup" name="pickup" placeholder="City, state" maxLength={160} />
        </div>
        <div className="form-field">
          <label htmlFor="quote-delivery">Delivery location</label>
          <input id="quote-delivery" name="delivery" placeholder="City, state, if applicable" maxLength={160} />
        </div>
        <div className="form-field form-wide">
          <label htmlFor="quote-dates">Preferred dates or rental term</label>
          <input id="quote-dates" name="dates" placeholder="Pickup date, delivery date, or rental duration" maxLength={200} />
        </div>
        <div className="form-field form-wide">
          <label htmlFor="quote-details">Freight or equipment details *</label>
          <textarea id="quote-details" name="details" rows={4} maxLength={2000} placeholder="Freight type, weight, dimensions, trailer type, or special requirements" required />
        </div>
      </div>
      {turnstileSiteKey ? (
        <>
          <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" />
          <div className="cf-turnstile" data-sitekey={turnstileSiteKey} data-appearance="interaction-only" />
        </>
      ) : null}
      <button className="button primary" type="submit" disabled={pending}>
        {pending ? "Sending…" : "Request Quote"} <span aria-hidden="true">→</span>
      </button>
      {notice ? <p className="form-error" role="alert">{notice}</p> : null}
      {saved ? (
        <div className="quote-draft" role="status">
          <p>Your request was received. One of our agents will follow up by email.</p>
        </div>
      ) : draftHref ? (
        <div className="quote-draft" role="alert">
          <p>We couldn’t submit your request online. Your details are in an email draft instead. Open it below, then send it from your email app.</p>
          <a className="button primary" href={draftHref}>Open Email Draft</a>
        </div>
      ) : null}
      <p className="form-note">
        You can also email your request directly to <a className="contact-email" href={`mailto:${inbox}`}>{inbox}</a>.
      </p>
    </form>
  );
}
