# Strategic Freight Group

The public site for Strategic Freight Group LLC, a Texas freight brokerage serving all 50 states. It follows the developer handoff: services, how a load moves, a review invitation, a quote request, and careers.

Contact on the page is info@strategicfreights.com and (214) 452-3026. Confirm both with the business before launch. The page does not publish customer reviews. Visitors email their own feedback and say whether it may be featured.

## Run it

```bash
npm install
npm run dev
```

## Quote requests

Preparing a quote always opens an email draft to the brokerage. When Supabase is connected, the same request is also stored in `quote_requests`.

1. Run [`supabase/schema.sql`](supabase/schema.sql) in the Supabase SQL editor.
2. Set `SUPABASE_URL` and `SUPABASE_ANON_KEY` for the server. The key stays on the server.

Without those values, the email draft still works and nothing is stored.
