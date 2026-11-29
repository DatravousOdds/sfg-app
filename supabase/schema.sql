-- Quote requests for Strategic Freight Group.
-- The site inserts with the server-side anon key. There is no public read.

create table if not exists quote_requests (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null,
  company text,
  email text not null,
  phone text,
  service text not null,
  pickup text,
  delivery text,
  dates text,
  details text not null
);

alter table quote_requests enable row level security;

-- Insert only: the site never reads quotes back.
grant insert on table quote_requests to anon, authenticated;

drop policy if exists "anon can insert quotes" on quote_requests;
create policy "anon can insert quotes" on quote_requests
  for insert to anon, authenticated
  with check (true);

-- Chat backups from tawk.to: finished chat transcripts and after-hours messages.
-- The site inserts with the server-side anon key. There is no public read.

create table if not exists chat_backups (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  event_id text not null unique,
  kind text not null check (kind in ('chat', 'ticket')),
  tawk_id text,
  visitor_email text,
  visitor_name text,
  transcript text not null,
  payload jsonb not null
);

alter table chat_backups enable row level security;

-- Insert only: the site never reads backups back, and backups can't be edited or deleted with the site's key.
grant insert on table chat_backups to anon, authenticated;
revoke update, delete, truncate on table chat_backups from anon, authenticated;

drop policy if exists "anon can insert chat backups" on chat_backups;
create policy "anon can insert chat backups" on chat_backups
  for insert to anon, authenticated
  with check (true);
