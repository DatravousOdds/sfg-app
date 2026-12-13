"use client";

import { useState } from "react";
import { AddressInput } from "@/components/address-input";
import { QuoteDatePicker } from "@/components/quote-date-picker";
import { Turnstile, takeToken } from "@/components/turnstile";
import { EMAIL } from "@/lib/application-rules";
import { shortenForDraft } from "@/lib/draft";
import { saveQuote } from "@/lib/quotes";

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

function formatHour(hour: number) {
  return `${hour % 12 || 12} ${hour < 12 ? "AM" : "PM"}`;
}

const timeWindows = Array.from({ length: 24 }, (_, hour) =>
  `${formatHour(hour)}–${formatHour((hour + 1) % 24)}`,
);

export function QuoteForm() {
  const [draftHref, setDraftHref] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, setPending] = useState(false);
  const [pickupDate, setPickupDate] = useState("");
  const [deliveryDate, setDeliveryDate] = useState("");
  const [deliveryDateCleared, setDeliveryDateCleared] = useState(false);

  function changePickupDate(date: string) {
    setPickupDate(date);
    if (deliveryDate && deliveryDate < date) {
      setDeliveryDate("");
      setDeliveryDateCleared(true);
    }
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;

    const data = new FormData(form);
    const pickupSchedule = [pickupDate, data.get("pickup-time")].filter(Boolean).join(" ");
    const deliverySchedule = [deliveryDate, data.get("delivery-time")].filter(Boolean).join(" ");
    const dates = [
      pickupSchedule && `Pickup: ${pickupSchedule}`,
      deliverySchedule && `Delivery: ${deliverySchedule}`,
      String(data.get("dates") ?? "").trim(),
    ].filter(Boolean).join(" | ");
    const quote = {
      name: String(data.get("name") ?? ""),
      company: String(data.get("company") ?? ""),
      email: String(data.get("email") ?? ""),
      phone: String(data.get("phone") ?? ""),
      service: String(data.get("service") ?? ""),
      pickup: String(data.get("pickup") ?? ""),
      delivery: String(data.get("delivery") ?? ""),
      dates,
      details: String(data.get("details") ?? ""),
      companyWebsite: String(data.get("website") ?? ""),
    };
    setDraftHref(null);
    setSaved(false);
    setPending(true);
    let stored = false;
    try {
      const result = await saveQuote({ ...quote, turnstileToken: await takeToken(form) });
      stored = result.saved;
    } catch {
      stored = false;
    }
    setPending(false);
    setSaved(stored);
    if (stored) {
      form.reset();
      setPickupDate("");
      setDeliveryDate("");
      setDeliveryDateCleared(false);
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
      `Preferred schedule or rental term: ${quote.dates}`,
      "",
      "Details:",
      shortenForDraft(quote.details),
    ].join("\r\n");

    setDraftHref(
      `mailto:${inbox}?subject=${encodeURIComponent("Quote Request - Strategic Freight Group")}&body=${encodeURIComponent(body)}`,
    );
  }

  return (
    <form className="quote-form wf" onSubmit={onSubmit} aria-labelledby="quote-form-title" noValidate={false}>
      <h3 id="quote-form-title">Let’s plan your next move.</h3>
      <p className="form-intro">Complete the details below and our team will follow up. Fields marked * are required.</p>
      <div className="hp" aria-hidden="true">
        {/* Not "company…": Chrome autofill fills that with the Company field and the quote reads as spam. */}
        <label htmlFor="quote-website">Website</label>
        <input id="quote-website" name="website" tabIndex={-1} autoComplete="off" />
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
          <input id="quote-email" name="email" type="email" autoComplete="email" pattern={EMAIL.source} maxLength={254} required />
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
          <AddressInput id="quote-pickup" name="pickup" placeholder="Street address, city, or ZIP" maxLength={160} />
        </div>
        <div className="form-field">
          <label htmlFor="quote-delivery">Delivery location</label>
          <AddressInput id="quote-delivery" name="delivery" placeholder="Address, city, or ZIP, if applicable" maxLength={160} />
        </div>
        <QuoteDatePicker id="quote-pickup-date" label="Pickup date" value={pickupDate} onChange={changePickupDate} />
        <QuoteDatePicker
          id="quote-delivery-date"
          label="Delivery date"
          value={deliveryDate}
          min={pickupDate}
          onChange={(date) => {
            setDeliveryDate(date);
            setDeliveryDateCleared(false);
          }}
        />
        <span className="form-wide" role="status" hidden={!deliveryDateCleared}>
          Choose a new delivery date on or after pickup.
        </span>
        {(["Pickup", "Delivery"]).map((stop) => {
          const name = `${stop.toLowerCase()}-time`;
          return (
            <div className="form-field" key={name}>
              <label htmlFor={`quote-${name}`}>{stop} time window (Optional)</label>
              <select id={`quote-${name}`} name={name} defaultValue="">
                <option value="">Select a local time window</option>
                {timeWindows.map((window) => <option key={window}>{window}</option>)}
              </select>
            </div>
          );
        })}
        <div className="form-field form-wide">
          <label htmlFor="quote-dates">Rental term or scheduling notes</label>
          <input id="quote-dates" name="dates" placeholder="Duration, flexible dates, or timing details" maxLength={200} />
        </div>
        <div className="form-field form-wide">
          <label htmlFor="quote-details">Freight or equipment details *</label>
          <textarea id="quote-details" name="details" rows={4} maxLength={2000} placeholder="Freight type, weight, dimensions, trailer type, or special requirements" required />
        </div>
      </div>
      <Turnstile />
      <button className="button primary" type="submit" disabled={pending}>
        {pending ? "Sending…" : "Request Quote"} <span aria-hidden="true">→</span>
      </button>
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
