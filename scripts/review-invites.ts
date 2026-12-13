// Run once the Google profile is verified and NEXT_PUBLIC_GOOGLE_REVIEW_URL is in .env:
//   npm run review-invites            lists who will get an email
//   npm run review-invites -- --send  sends them
import { sendReviewInvites } from "../src/lib/review-invites.ts";

const send = process.argv.includes("--send");
const { listed, sent } = await sendReviewInvites({ googleUrl: process.env.NEXT_PUBLIC_GOOGLE_REVIEW_URL ?? "", send });
console.log(
  send
    ? `Sent ${sent} of ${listed}.${sent < listed ? " Rerun to retry the rest." : ""}`
    : `${listed} waiting. Delete any junk rows in Supabase (review_queue), then rerun with -- --send.`,
);
if (send && sent < listed) process.exitCode = 1;
