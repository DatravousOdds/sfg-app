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

-- The whole file stays safe to rerun: the owner can paste all of it into the SQL editor again.
-- Nothing here touches quote_requests or any existing row.

-- Backup copies of tawk.to chat transcripts and after-hours messages (tickets).
-- The site inserts with the server-side anon key from POST /api/tawk-webhook.
-- Staff read it only in the Supabase dashboard. There is no public read.

create table if not exists chat_backups (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),   -- when our site received the delivery
  event_id text not null unique,                   -- X-Hook-Event-Id (same on every retry); a repeat insert fails with 23505 and the site treats that as "already saved"
  kind text not null check (kind in ('chat', 'ticket')), -- 'chat' = finished chat transcript, 'ticket' = after-hours message
  tawk_id text,                                    -- tawk.to's chat or ticket id, to find the same conversation in the tawk.to dashboard
  visitor_email text,                              -- to find a person: follow-ups and deletion requests
  visitor_name text,
  transcript text not null,                        -- readable text in the dashboard: one line per chat message (US Central times), or the ticket's subject and message
  payload jsonb not null                           -- the full delivery as tawk.to sent it, so nothing is lost if a field moves
);

alter table chat_backups enable row level security;

-- Insert only: the site never reads backups back (so it never chains .select() on the insert).
grant insert on table chat_backups to anon, authenticated;

drop policy if exists "anon can insert chat backups" on chat_backups;
create policy "anon can insert chat backups" on chat_backups
  for insert to anon, authenticated
  with check (true);
