import { reviewInvite, type QueuedReview } from "./quote-email.ts";
import { adminClient, sendAlert } from "./server.ts";

type Options = {
  /** The Google "Ask for reviews" link. */
  googleUrl: string;
  /** False only lists who would get an email, so a person can delete junk rows first. */
  send: boolean;
  log?: (line: string) => void;
  /** Between emails, to stay under Resend's rate limit. */
  pauseMs?: number;
};

/**
 * Emails every queued reviewer who hasn't had their Google link yet. A row is marked invited only
 * after Resend accepts its email, so rerunning retries the failures and skips everyone else.
 */
export async function sendReviewInvites({ googleUrl, send, log = console.log, pauseMs = 600 }: Options) {
  if (!googleUrl.startsWith("https://")) throw new Error("Set NEXT_PUBLIC_GOOGLE_REVIEW_URL to the Google review link first.");
  const supabase = adminClient();
  if (!supabase) throw new Error("Set SUPABASE_URL and SUPABASE_SECRET_KEY.");

  const rows: (QueuedReview & { id: string; email: string })[] = [];
  const pageSize = 100;
  let lastId: string | undefined;
  for (;;) {
    const query = supabase
      .from("review_queue")
      .select("id, name, email, service, rating, review, created_at")
      .is("invited_at", null)
      .order("id")
      .limit(pageSize);
    const { data, error } = await (lastId ? query.gt("id", lastId) : query);
    if (error) throw new Error(`Couldn't read the review queue: ${error.message}`);
    rows.push(...data);
    if (data.length < pageSize) break;
    lastId = data.at(-1)?.id;
  }
  rows.sort((a, b) => a.created_at.localeCompare(b.created_at));

  let sent = 0;
  for (const [i, row] of rows.entries()) {
    log(`${row.created_at.slice(0, 10)}  ${row.name} <${row.email}>  ${row.rating}/5  ${row.review.replace(/\s+/g, " ").slice(0, 70)}`);
    if (!send) continue;
    if (i) await new Promise((resolve) => setTimeout(resolve, pauseMs));
    const accepted = await sendAlert({
      from: "Strategic Freight Group <reviews@shipsfg.com>",
      to: row.email,
      idempotencyKey: `review-invite/${row.id}`,
      ...reviewInvite(row, googleUrl),
    });
    if (!accepted) continue;
    sent++;
    const marked = await supabase.from("review_queue").update({ invited_at: new Date().toISOString() }).eq("id", row.id);
    if (marked.error) {
      throw new Error(`Invite ${row.id} was accepted but could not be marked sent: ${marked.error.message}. Reconcile invited_at before retrying after 24 hours.`);
    }
  }
  return { listed: rows.length, sent };
}
