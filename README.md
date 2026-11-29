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
2. Copy `.env.example` to `.env.local` and set `SUPABASE_URL` and `SUPABASE_ANON_KEY`. The key stays on the server.
3. To get an email for each new quote, set `SHIPSFG_RESEND_API_KEY` and `OWNER_EMAIL`. Emails come from quotes@shipsfg.com, so shipsfg.com must stay verified in Resend. Replying to the email replies to the customer.

Without the Supabase values nothing is stored and every visitor gets the email draft. Failed saves and failed emails are logged on the server.
