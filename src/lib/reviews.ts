"use server";

import { EMAIL } from "./application-rules.ts";
import { adminClient, passedSpamCheck } from "./server.ts";

// Keep in step with the list in src/components/review-form.tsx.
const services = [
  "Dedicated box trucks",
  "Dry vans",
  "Flatbeds",
  "Trailer rentals",
  "Trailer leasing",
  "Power-only moves",
  "Other",
];

export type ReviewInput = {
  rating: number;
  name: string;
  email: string;
  service: string;
  review: string;
  companyWebsite: string;
  turnstileToken: string;
};

/** Queues a review while the Google profile isn't verified. Nothing is emailed until `npm run review-invites`. */
export async function saveReview(input: ReviewInput): Promise<{ saved: boolean }> {
  if (input.companyWebsite.trim()) {
    console.error("Review not saved: hidden spam field was filled.");
    return { saved: false };
  }

  const row = {
    name: input.name.trim().slice(0, 100),
    email: input.email.trim().slice(0, 254),
    service: input.service,
    rating: input.rating,
    review: input.review.trim().slice(0, 2000),
  };
  if (
    !row.name ||
    !row.review ||
    !EMAIL.test(row.email) ||
    !services.includes(row.service) ||
    !Number.isInteger(row.rating) ||
    row.rating < 1 ||
    row.rating > 5
  ) {
    console.error("Review not saved: a required field is missing or invalid.");
    return { saved: false };
  }
  if (!(await passedSpamCheck(input.turnstileToken))) return { saved: false };

  try {
    const supabase = adminClient();
    if (!supabase) return { saved: false };
    const { error } = await supabase.from("review_queue").insert(row).abortSignal(AbortSignal.timeout(8000));
    if (error) {
      console.error("Review not saved:", error.message);
      return { saved: false };
    }
    return { saved: true };
  } catch (error) {
    console.error("Review not saved:", error);
    return { saved: false };
  }
}
