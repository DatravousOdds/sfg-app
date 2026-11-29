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
