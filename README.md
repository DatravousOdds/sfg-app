# SDFD Desk

The website for the simplified SDFD developer guide. The book is USDT/RUB against the MOEX future USDRUBF: two spread directions, one position, open at 1.0%, close at 0.3%, size $50,000.

The desk displays those settings, quotes, and a log. It does not place orders.

## Run it

```bash
npm install
npm run dev
```

Open the local URL Next prints. The pages follow the guide: Overview, Guide, Method, Desk, and Runbook.

Without Supabase credentials the Desk shows a labeled sample session from the morning of November 17, 2026 (Central Time).

## Supabase

1. Create a project.
2. Run [`supabase/schema.sql`](supabase/schema.sql) in the SQL editor. It creates four read-only tables and seeds the sample session.
3. Set `SUPABASE_URL` and `SUPABASE_ANON_KEY` for the server. The anon key stays on the server. Row level security allows select and blocks writes from the site.

The site reads:

- `strategy_settings` — the simplified config: thresholds, size, nudge, lot, symbols, timeouts, risk, Moscow session hours, and watch levels
- `spread_snapshots` — bid and ask on each venue
- `positions` — the single open book, if any
- `activity_log` — start, spread, done, watch, error, result, stop

Spreads are computed in the app from the stored quotes:

- A = (crypto bid / MOEX ask − 1) × 100
- B = (MOEX bid / crypto ask − 1) × 100

The chosen spread is the larger positive value. A crossed quote (bid at or above ask) is dropped.

## Method page

The calculator uses the same formula in the browser so you can change the four prices and the two thresholds. Those edits stay on the page.
