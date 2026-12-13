-- Strategic Freight Group: tables and storage for the website forms.
-- Idempotent: run the whole file in the Supabase SQL editor. Re-running it is safe.
--
-- Access model: the site's server talks to Supabase with the SECRET key (service_role,
-- bypasses RLS). anon and authenticated get nothing: RLS is on with no policies, table
-- grants are revoked, and the résumé bucket has no storage policies. A leaked publishable
-- key can't write rows or touch résumés. The dashboard can read everything.

begin;
set local lock_timeout = '5s';

-- Quote requests --------------------------------------------------------------

create table if not exists quote_requests (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null,
  company text,
  email text,
  phone text,
  service text not null,
  pickup text,
  delivery text,
  dates text,
  details text not null
);

-- The chat assistant asks for "phone or email", so a request can come with only a phone number.
alter table quote_requests alter column email drop not null;
alter table quote_requests drop constraint if exists quote_requests_email_or_phone;
alter table quote_requests add constraint quote_requests_email_or_phone check (email is not null or phone is not null);

alter table quote_requests enable row level security;

-- The site used to insert with the publishable key, which let anyone skip saveQuote's
-- checks by calling the Data API directly. The server now uses the secret key, so close it.
drop policy if exists "anon can insert quotes" on quote_requests;
revoke all on quote_requests from anon, authenticated;
-- This project doesn't grant table privileges to the API roles by default, and service_role
-- bypasses RLS but not privileges. Without this the secret key's inserts fail.
grant insert on quote_requests to service_role;

-- Job applications ("Join Our Team") -----------------------------------------

create table if not exists job_applications (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null,
  email text not null,
  phone text,
  location text,
  role text,
  availability text,
  experience text not null,
  -- Object name in the private "resumes" bucket (Dashboard > Storage > resumes). Null means
  -- no résumé. The server reads the object before it inserts the row, so a set path always
  -- has a file. Unique, so replaying a save can't create a second row for one file.
  resume_path text unique
);

alter table job_applications enable row level security;
revoke all on job_applications from anon, authenticated;
grant insert on job_applications to service_role;
-- saveApplication looks up a résumé path before downloading it, so a replayed save costs one query.
grant select on job_applications to service_role;

-- Résumé bucket ----------------------------------------------------------------

-- Private. The browser uploads straight to Storage with a one-shot signed URL, so the bytes
-- never pass through the site's server. Storage enforces these limits on upload. Keep them
-- equal to RESUME_MAX_BYTES / RESUME_TYPES in src/lib/application-rules.ts; `npm test`
-- fails when they drift.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'resumes',
  'resumes',
  false,
  5242880,
  array[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ]
)
on conflict (id) do update set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- No storage.objects policies for "resumes" on purpose: uploads are authorized by the
-- signed URL token, reads happen only in the dashboard or with the secret key.

-- Chat backups from tawk.to ----------------------------------------------------

-- Finished chat transcripts and after-hours messages, inserted by /api/tawk-webhook.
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
drop policy if exists "anon can insert chat backups" on chat_backups;
revoke all on chat_backups from anon, authenticated;
-- Insert only: the webhook never reads backups back.
grant insert on chat_backups to service_role;

-- Reviews waiting for Google ----------------------------------------------------

-- Saved by the website's review form while the Google Business Profile isn't verified.
-- Once it is, `npm run review-invites` emails each person their review and the Google link
-- (they post it themselves: Google doesn't let a business post for customers), then sets
-- invited_at so a rerun skips them.
create table if not exists review_queue (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null,
  email text not null,
  service text not null,
  rating smallint not null check (rating between 1 and 5),
  review text not null,
  invited_at timestamptz
);

alter table review_queue enable row level security;
revoke all on review_queue from anon, authenticated;
-- The form inserts; the invite command reads unsent rows and marks them sent.
grant insert, select, update on review_queue to service_role;

-- So the Data API sees new tables right away instead of failing until it refreshes.
notify pgrst, 'reload schema';

commit;

-- Orphaned résumés: the upload landed but the application was not saved (save failed, the
-- file failed the server's checks, or the visitor closed the tab). List them with:
--
--   select o.name, o.created_at
--   from storage.objects o
--   where o.bucket_id = 'resumes'
--     and not exists (select 1 from job_applications a where a.resume_path = o.name)
--   order by o.created_at;
--
-- Delete them from the Storage page, not with SQL (a SQL delete leaves the file bytes behind).
