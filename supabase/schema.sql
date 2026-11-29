-- Quote requests for Strategic Freight Group.
-- Only the site's server writes here, with the secret key (service_role). The public keys get no access.
-- Safe to re-run.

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

-- Insert only: the site never reads quotes back. service_role skips RLS, so it needs no policy.
revoke all on table quote_requests from anon, authenticated;
grant insert on table quote_requests to service_role;
drop policy if exists "anon can insert quotes" on quote_requests;
