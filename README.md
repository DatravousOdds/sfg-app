# Strategic Freight Group

The public site for Strategic Freight Group LLC, a Texas freight brokerage serving all 50 states. It follows the developer handoff: services, how a load moves, a review invitation, a quote request, and careers.

Contact on the page is info@shipsfg.com and (214) 452-3026. Confirm both with the business before launch. The page does not publish customer reviews. Visitors email their own feedback and say whether it may be featured.

## Run it

```bash
npm install
npm run dev
```

## Quote requests

Submitting the form stores the request in the Supabase `quote_requests` table. If the save fails or Supabase is not connected, the visitor gets an email draft to the brokerage instead.

1. Run [`supabase/schema.sql`](supabase/schema.sql) in the Supabase SQL editor.
2. Copy `.env.example` to `.env.local` and set `SUPABASE_URL` and `SUPABASE_SECRET_KEY` (Project Settings → API Keys → secret key). The key stays on the server, and it is the only key that can add quotes.
3. To get an email for each new quote, set `SHIPSFG_RESEND_API_KEY` and `OWNER_EMAIL`. Emails come from quotes@shipsfg.com, so shipsfg.com must stay verified in Resend. Replying to the email replies to the customer.
4. Create a Turnstile widget in the Cloudflare dashboard for your domain (and `localhost` for development), then set `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`, and `TURNSTILE_HOSTNAMES` (the sites a token may come from: `localhost` in development, `shipsfg.com,www.shipsfg.com` in production, never `localhost` there). The server checks every quote with Cloudflare before saving or emailing it. For local testing, Cloudflare's always-pass keys work: site key `1x00000000000000000000AA`, secret `1x0000000000000000000000000000000AA`, and `TURNSTILE_HOSTNAMES=example.com`.

Without the Supabase or Turnstile values nothing is stored and every visitor gets the email draft. Failed saves and failed emails are logged on the server.
