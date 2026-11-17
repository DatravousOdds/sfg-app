# SDFD Desk

A small operator site for the simplified crypto–MOEX arbitrage rules: two spread directions, one position, and fixed open, close, and size levels.

The desk displays quotes and a log. It does not place orders.

## Run it

```bash
npm install
npm run dev
```

Open the local URL Next prints. The pages are Overview, Method, Desk, and Runbook.

Without Supabase credentials the Desk shows a labeled sample session from the morning of November 17, 2026 (Central Time).

## Supabase

1. Create a project.
2. Run [`supabase/schema.sql`](supabase/schema.sql) in the SQL editor. It creates four read-only tables and seeds the sample session.
3. Set `SUPABASE_URL` and `SUPABASE_ANON_KEY` for the server. The anon key stays on the server. Row level security allows select and blocks writes from the site.

The site reads:

- `strategy_settings` — open percent, close percent, volume, ruble nudge, MOEX lot size
- `spread_snapshots` — bid and ask on each venue
- `positions` — the single open book, if any
- `activity_log` — start, spread, done, watch, error, result, stop

Spreads are computed in the app from the stored quotes:

- A = (crypto bid / MOEX ask − 1) × 100
- B = (MOEX bid / crypto ask − 1) × 100

The chosen spread is the larger positive value. A crossed quote (bid at or above ask) is dropped.

## Method page

The calculator uses the same formula in the browser so you can change the four prices and the two thresholds. Those edits stay on the page.
