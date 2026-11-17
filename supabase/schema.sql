-- SDFD Desk read model. Run in the Supabase SQL editor.
-- The site selects these tables with the anon key and never writes.

create table if not exists strategy_settings (
  id bigint generated always as identity primary key,
  spread_open_pct numeric not null default 1.0,
  spread_close_pct numeric not null default 0.3,
  volume_usd numeric not null default 50000,
  price_adjustment_rub numeric not null default 0.03,
  moex_lot_usd numeric not null default 1000,
  crypto_symbol text not null default 'USDT/RUB',
  moex_symbol text not null default 'USDRUBF',
  order_timeout_sec integer not null default 30,
  position_timeout_sec integer not null default 3600,
  max_positions integer not null default 1,
  max_drawdown_pct numeric not null default 1.0,
  min_balance_reserve numeric not null default 1.1,
  moex_main text not null default '10:00–18:45',
  moex_clearing text not null default '18:45–19:05',
  moex_evening text not null default '19:05–23:50',
  crypto_hours text not null default '24 hours',
  update_interval_sec integer not null default 1,
  high_spread_alert numeric not null default 2.0,
  low_execution_sec integer not null default 5,
  position_stuck_sec integer not null default 1800
);

alter table strategy_settings add column if not exists crypto_symbol text not null default 'USDT/RUB';
alter table strategy_settings add column if not exists moex_symbol text not null default 'USDRUBF';
alter table strategy_settings add column if not exists order_timeout_sec integer not null default 30;
alter table strategy_settings add column if not exists position_timeout_sec integer not null default 3600;
alter table strategy_settings add column if not exists max_positions integer not null default 1;
alter table strategy_settings add column if not exists max_drawdown_pct numeric not null default 1.0;
alter table strategy_settings add column if not exists min_balance_reserve numeric not null default 1.1;
alter table strategy_settings add column if not exists moex_main text not null default '10:00–18:45';
alter table strategy_settings add column if not exists moex_clearing text not null default '18:45–19:05';
alter table strategy_settings add column if not exists moex_evening text not null default '19:05–23:50';
alter table strategy_settings add column if not exists crypto_hours text not null default '24 hours';
alter table strategy_settings add column if not exists update_interval_sec integer not null default 1;
alter table strategy_settings add column if not exists high_spread_alert numeric not null default 2.0;
alter table strategy_settings add column if not exists low_execution_sec integer not null default 5;
alter table strategy_settings add column if not exists position_stuck_sec integer not null default 1800;

create table if not exists spread_snapshots (
  id text primary key,
  recorded_at timestamptz not null,
  crypto_bid numeric not null,
  crypto_ask numeric not null,
  moex_bid numeric not null,
  moex_ask numeric not null
);

create table if not exists positions (
  id text primary key,
  is_open boolean not null default false,
  direction text,
  opened_at timestamptz,
  volume_usd numeric,
  entry_spread numeric
);

create table if not exists activity_log (
  id text primary key,
  recorded_at timestamptz not null,
  level text not null check (level in ('start', 'spread', 'ok', 'warn', 'error', 'pnl', 'stop')),
  message text not null
);

alter table strategy_settings enable row level security;
alter table spread_snapshots enable row level security;
alter table positions enable row level security;
alter table activity_log enable row level security;

drop policy if exists "anon can read strategy" on strategy_settings;
drop policy if exists "anon can read snapshots" on spread_snapshots;
drop policy if exists "anon can read positions" on positions;
drop policy if exists "anon can read activity" on activity_log;

create policy "anon can read strategy" on strategy_settings
  for select to anon, authenticated using (true);
create policy "anon can read snapshots" on spread_snapshots
  for select to anon, authenticated using (true);
create policy "anon can read positions" on positions
  for select to anon, authenticated using (true);
create policy "anon can read activity" on activity_log
  for select to anon, authenticated using (true);

insert into strategy_settings (spread_open_pct, spread_close_pct, volume_usd, price_adjustment_rub, moex_lot_usd)
select 1.0, 0.3, 50000, 0.03, 1000
where not exists (select 1 from strategy_settings);

insert into spread_snapshots (id, recorded_at, crypto_bid, crypto_ask, moex_bid, moex_ask) values
  ('q-0916', '2026-11-17T15:16:00Z', 96.15, 96.45, 95.85, 96.05),
  ('q-0848', '2026-11-17T14:48:00Z', 97.05, 97.30, 95.90, 96.40),
  ('q-0822', '2026-11-17T14:22:00Z', 97.40, 97.60, 95.70, 96.20),
  ('q-0805', '2026-11-17T14:05:00Z', 96.80, 97.00, 95.40, 95.90),
  ('q-0740', '2026-11-17T13:40:00Z', 96.20, 96.40, 95.10, 95.55)
on conflict (id) do nothing;

insert into positions (id, is_open, direction, opened_at, volume_usd, entry_spread) values
  ('pos-sample', true, 'CRYPTO→MOEX', '2026-11-17T14:22:00Z', 50000, 1.2474)
on conflict (id) do nothing;

insert into activity_log (id, recorded_at, level, message) values
  ('log-1', '2026-11-17T13:31:00Z', 'start', 'Desk started in dry-run. Fixed rules loaded from strategy settings.'),
  ('log-2', '2026-11-17T13:40:00Z', 'spread', 'Crypto toward MOEX at +0.68%. Under the 1.00% open level. Flat.'),
  ('log-3', '2026-11-17T14:05:00Z', 'spread', 'Spread reached +0.94%. Still watching a single candidate.'),
  ('log-4', '2026-11-17T14:22:00Z', 'ok', 'Opened one CRYPTO→MOEX position at +1.25% for $50,000.'),
  ('log-5', '2026-11-17T14:48:00Z', 'warn', 'Spread compressed to +0.67%. Position stays open until 0.30%.'),
  ('log-6', '2026-11-17T15:16:00Z', 'pnl', 'Spread is +0.10%. Close rule is met. Dry-run would flatten the book.')
on conflict (id) do nothing;
