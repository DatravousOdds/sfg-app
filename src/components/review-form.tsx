"use client";

import { useState } from "react";
import { Turnstile, takeToken } from "@/components/turnstile";
import { EMAIL } from "@/lib/application-rules";
import { shortenForDraft } from "@/lib/draft";
import { saveReview } from "@/lib/reviews";

// Keep in step with the list in src/lib/reviews.ts.
const services = [
  "Dedicated box trucks",
  "Dry vans",
  "Flatbeds",
  "Trailer rentals",
  "Trailer leasing",
  "Power-only moves",
  "Other",
];

const words = ["Pick a rating", "Poor", "Fair", "Good", "Very good", "Excellent"];

/** Shown while the Google profile isn't verified: saves the review so we can email the Google link later. */
export function ReviewForm() {
  const [rating, setRating] = useState(0);
  const [pending, setPending] = useState(false);
  const [saved, setSaved] = useState<{ name: string; email: string } | null>(null);
  const [draftHref, setDraftHref] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;

    const data = new FormData(form);
    const review = {
      rating: Number(data.get("rating")),
      name: String(data.get("name") ?? ""),
      email: String(data.get("email") ?? ""),
      service: String(data.get("service") ?? ""),
      review: String(data.get("review") ?? ""),
      companyWebsite: String(data.get("website") ?? ""),
    };
    setDraftHref(null);
    setPending(true);
    let stored = false;
    try {
      stored = (await saveReview({ ...review, turnstileToken: await takeToken(form) })).saved;
    } catch {
      stored = false;
    }
    setPending(false);
    if (stored) {
      setSaved({ name: review.name.trim().split(/\s+/)[0], email: review.email.trim() });
      return;
    }

    const body = [
      "Hello Strategic Freight Group,",
      "",
      `Name: ${review.name}`,
      `Service used: ${review.service}`,
      `Rating: ${review.rating} of 5`,
      "",
      "My review:",
      shortenForDraft(review.review),
    ].join("\r\n");
    setDraftHref(
      `mailto:info@shipsfg.com?subject=${encodeURIComponent("Customer Review - Strategic Freight Group")}&body=${encodeURIComponent(body)}`,
    );
  }

  if (saved) {
    return (
      <div role="status">
        <h3>Thanks, {saved.name}. Your review is saved.</h3>
        <p>
          Our Google page is almost ready. When it’s live, we’ll email <strong>{saved.email}</strong> with your review and a link to post it on Google. It takes about a minute.
        </p>
      </div>
    );
  }

  return (
    <form className="review-form" onSubmit={onSubmit} aria-labelledby="review-form-title">
      <h3 id="review-form-title">Tell us how we did.</h3>
      <p>Our Google page is still being set up. Leave your review here and we’ll email you a link to post it on Google as soon as the page is live.</p>
      <div className="hp" aria-hidden="true">
        <label htmlFor="review-website">Website</label>
        <input id="review-website" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <fieldset className="stars">
        <legend>Your rating *</legend>
        <div>
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className={n <= rating ? "on" : undefined}>
              <input type="radio" name="rating" value={n} required aria-label={`${n} ${n === 1 ? "star" : "stars"}`} onChange={() => setRating(n)} />
              <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />
              </svg>
            </label>
          ))}
          <span>{words[rating]}</span>
        </div>
      </fieldset>
      <div className="form-grid">
        <div className="form-field">
          <label htmlFor="review-name">Name *</label>
          <input id="review-name" name="name" autoComplete="name" maxLength={100} required />
        </div>
        <div className="form-field">
          <label htmlFor="review-email">Email *</label>
          <input id="review-email" name="email" type="email" autoComplete="email" pattern={EMAIL.source} maxLength={254} required />
        </div>
        <div className="form-field form-wide">
          <label htmlFor="review-service">Service we helped with *</label>
          <select id="review-service" name="service" required defaultValue="">
            <option value="">Select a service</option>
            {services.map((service) => (
              <option key={service}>{service}</option>
            ))}
          </select>
        </div>
        <div className="form-field form-wide">
          <label htmlFor="review-text">Your review *</label>
          <textarea id="review-text" name="review" rows={4} maxLength={2000} required />
        </div>
      </div>
      <Turnstile />
      <button className="button primary" type="submit" disabled={pending}>
        {pending ? "Saving…" : "Save my review"} <span aria-hidden="true">→</span>
      </button>
      {draftHref ? (
        <div className="quote-draft" role="alert">
          <p>We couldn’t save your review online. It’s in an email draft instead. Open it below, then send it from your email app.</p>
          <a className="button primary" href={draftHref}>Open Email Draft</a>
        </div>
      ) : null}
      <p className="review-note">
        We only use your email to send you the Google link, once. See our <a href="/privacy">privacy notice</a>.
      </p>
    </form>
  );
}
