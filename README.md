# Strategic Freight Group

The public site for Strategic Freight Group LLC, a Texas freight brokerage serving all 50 states. It follows the developer handoff: services, how a load moves, a review invitation, a quote request, and careers.

Contact on the page is info@shipsfg.com and (214) 452-3026. Confirm both with the business before launch. The page does not publish customer reviews. Visitors email their own feedback and say whether it may be featured.

## Run it

```bash
npm install
npm run dev
```

## Quote requests and job applications

The quote form and the Join Our Team form save to Supabase. If a save fails or Supabase is not connected, the visitor gets an email draft to the brokerage instead.

1. Run [`supabase/schema.sql`](supabase/schema.sql) in the Supabase SQL editor. It creates the `quote_requests` and `job_applications` tables and the private `resumes` bucket, and it removes public write access. Re-running it is safe.
2. Copy `.env.example` to `.env.local` and set `SUPABASE_URL` and `SUPABASE_SECRET_KEY` (Dashboard > API Keys > Secret). The secret key bypasses row-level security, so it stays on the server and never goes in a `NEXT_PUBLIC_` variable.
3. To get an email for each new quote or application, set `SHIPSFG_RESEND_API_KEY` and `OWNER_EMAIL`. Quotes come from quotes@shipsfg.com and applications from careers@shipsfg.com, so shipsfg.com must stay verified in Resend. Replying to the email replies to the visitor. Application emails attach the résumé when one was sent.
4. Create a Turnstile widget in the Cloudflare dashboard for your domain (and `localhost` for development), then set `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`, and `TURNSTILE_HOSTNAMES` (the sites a token may come from: `localhost` in development, `shipsfg.com,www.shipsfg.com` in production, never `localhost` there). The server checks every quote, job application and résumé upload with Cloudflare before saving, storing or emailing anything. For local testing, Cloudflare's always-pass keys work: site key `1x00000000000000000000AA`, secret `1x0000000000000000000000000000000AA`, and `TURNSTILE_HOSTNAMES=example.com`.

Quotes are in Table editor > `quote_requests`. Applications are in Table editor > `job_applications`, and résumés are in Storage > `resumes`.

Without the Supabase values nothing is stored and every visitor gets the email draft; without the Turnstile values the same is true for quotes and job applications. Failed saves and failed emails are logged on the server.

Run the tests with `npm test`.
