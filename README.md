# Strategic Freight Group

The public site for Strategic Freight Group LLC, a Texas freight brokerage serving all 50 states. It follows the developer handoff: services, how a load moves, a review invitation, a quote request, and careers.

Contact on the page is info@shipsfg.com and (214) 452-3026. Confirm both with the business before launch. The page does not publish customer reviews. "Leave a Review" opens the business's Google review form in a new tab when `NEXT_PUBLIC_GOOGLE_REVIEW_URL` is set (Google Business Profile → Ask for reviews → copy the link, like `https://g.page/r/…/review`; rebuild after changing it). Until then, the Reviews section shows a form that saves each review to the `review_queue` table (rerun `supabase/schema.sql` once to create it). Once the profile is verified, set the link in `.env` and Netlify, redeploy, then run `npm run review-invites` to list who's waiting, delete any junk rows in Supabase, and run `npm run review-invites -- --send`. Each person gets one email with their review and the Google link, and posts it themselves: Google doesn't let a business post reviews for customers. Rerunning skips anyone already emailed.

## Run it

```bash
npm install
npm run dev
npm test
```

## Drivers

Drivers and carriers don't use the Join Our Team form. The homepage Drivers section and `/drivers` explain the outside onboarding packet and link to it. The link and the packet's four steps live in [`src/lib/drivers.ts`](src/lib/drivers.ts); update them there if the packet changes. Have the business confirm the page's wording (that the team reaches out after a packet, the direct-deposit line, the equipment list) before launch.

## Quote requests and job applications

The quote form and the Join Our Team form save to Supabase. If a save fails or Supabase is not connected, the visitor gets an email draft to the brokerage instead.

1. Run [`supabase/schema.sql`](supabase/schema.sql) in the Supabase SQL editor. It creates the `quote_requests` and `job_applications` tables and the private `resumes` bucket, and it removes public write access. Re-running it is safe.
2. Copy `.env.example` to `.env.local` and set `SUPABASE_URL` and `SUPABASE_SECRET_KEY` (Dashboard > API Keys > Secret). The secret key bypasses row-level security, so it stays on the server and never goes in a `NEXT_PUBLIC_` variable.
3. To get an email for each new quote or application, set `SHIPSFG_RESEND_API_KEY` and `OWNER_EMAIL`. Quotes come from quotes@shipsfg.com and applications from careers@shipsfg.com, so shipsfg.com must stay verified in Resend. Replying to the email replies to the visitor. Application emails attach the résumé when one was sent. Each applicant also gets a short "thanks for applying" email; their replies go to info@shipsfg.com.
4. Create a Turnstile widget in the Cloudflare dashboard for your domain (and `localhost` for development), then set `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`, and `TURNSTILE_HOSTNAMES` (the sites a token may come from: `localhost` in development, `shipsfg.com,www.shipsfg.com` in production, never `localhost` there). The server checks every quote, job application and résumé upload with Cloudflare before saving, storing or emailing anything. For local testing, Cloudflare's always-pass keys work: site key `1x00000000000000000000AA`, secret `1x0000000000000000000000000000000AA`, and `TURNSTILE_HOSTNAMES=example.com`.
5. For address suggestions in the location fields, set `GEOAPIFY_API_KEY` (a Geoapify project's API key). It stays on the server: the forms ask `/api/address`, which asks Geoapify. Without it the fields still work as plain text.

Quotes are in Table editor > `quote_requests`. Applications are in Table editor > `job_applications`, and résumés are in Storage > `resumes`.

Without the Supabase values nothing is stored and every visitor gets the email draft; without the Turnstile values the same is true for quotes and job applications. Failed saves and failed emails are logged on the server.

## Chat assistant

"Chat with us" opens a scripted assistant (no AI) that asks a shipper about their load one question at a time, reads the answers back, and saves them as a quote request, with the same spam check and owner email as the quote form. Chat requests show "Chat assistant" as the service, have the answers in `details`, and may have a phone number instead of an email. The questions are in [`src/lib/chat-script.ts`](src/lib/chat-script.ts). They are a draft until the business approves them.

Run [`supabase/schema.sql`](supabase/schema.sql) again after updating: it lets a quote request have a phone number without an email. Until then, chat requests that give only a phone number fail, and the visitor is asked to call or email instead.

## Live chat

tawk.to's script loads only when someone chooses "Chat with a person" in the assistant, so visitors who never do get no tawk.to cookies. Then tawk.to's own window replaces the assistant. If tawk.to can't load (ad blockers often block it), the visitor still has the phone number and email address.

1. First confirm that tawk.to's free plan includes webhooks (Administration → Settings → Webhooks). Chat works without them, but nothing is backed up.
2. In tawk.to, open Administration → Chat Widget and copy the `src` URL from the widget code (`https://embed.tawk.to/…/…`) into `NEXT_PUBLIC_TAWK_EMBED_URL`. The site reads it at build time, so rebuild and redeploy after you change it. Without it the assistant offers only the phone number and email.
3. Set these in the tawk.to dashboard:
   - The widget bubble is amber (#f2b365) and sits bottom-right.
   - The pre-chat form requires email, with name optional, and shows the line "We save chat transcripts. See shipsfg.com/privacy." The offline form shows the same line.
   - File uploads are off. AI features are off.
   - Business hours are Mon–Fri, 8 AM–5 PM Central, with the offline form on after hours.

## Chat backups

Each finished chat transcript and each after-hours message is copied to the Supabase `chat_backups` table. Read it in the Supabase dashboard (Table editor → `chat_backups`). The site can only add rows.

1. Run [`supabase/schema.sql`](supabase/schema.sql) again in the SQL editor. It adds `chat_backups` and is safe to rerun.
2. In tawk.to, open Administration → Settings → Webhooks. Add `https://<your domain>/api/tawk-webhook` with the events for chat transcripts and new tickets. Copy the webhook's secret into `TAWK_WEBHOOK_SECRET`.
3. Finish a test chat and leave an after-hours message, then check that both rows appear.

If a save fails, the site answers with an error and tawk.to retries for up to 12 hours. Retries are stored once. Staff replies to after-hours messages and chats from before setup are not backed up.

To handle a deletion request, check the rows first, then delete them here and in tawk.to:

```sql
select id, created_at, kind, visitor_email from chat_backups where lower(visitor_email) = lower('person@example.com');
delete from chat_backups where lower(visitor_email) = lower('person@example.com');
delete from quote_requests where lower(email) = lower('person@example.com');
```

The first query matches the email from the chat form. If it finds nothing, search the full deliveries with `where payload::text ilike '%person@example.com%'`.

## Before launch

Have the business confirm the wording of `/privacy`. Whenever the wording changes, update the "Last updated" date at the top of `src/app/privacy/page.tsx`.

The site's address for search engines is `SITE_URL` in `src/lib/site.ts` (`https://shipsfg.com`; `www` redirects there). Add the site to Google Search Console and submit `https://shipsfg.com/sitemap.xml`. A new page needs an entry in `src/app/sitemap.ts` and its own `alternates.canonical`; `npm test` fails until it has both.
