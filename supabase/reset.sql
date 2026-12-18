-- Ramaiah Capital - Supabase reset + admin seed
-- WARNING: this drops and recreates the nine app tables.
-- Paste the ENTIRE file into Supabase SQL Editor and click Run.
-- Make sure nothing is selected and the query ends with a semicolon.

drop table if exists public.site_content cascade;
drop table if exists public.loan_applications cascade;
drop table if exists public.legacy_loan_applications cascade;
drop table if exists public.career_applications cascade;
drop table if exists public.admin_users cascade;
drop table if exists public.customer_users cascade;
drop table if exists public.contacts cascade;
drop table if exists public.complaints cascade;
drop table if exists public.partner_enquiries cascade;

create table public.site_content (
  key text primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table public.loan_applications (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.legacy_loan_applications (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.career_applications (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.admin_users (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.customer_users (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.contacts (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.complaints (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.partner_enquiries (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- No admin login is seeded here on purpose. Logins are owned by Supabase Auth:
--   1. Create the staff user in Supabase Dashboard -> Authentication -> Users
--      (set the email/password and enable "Auto Confirm User").
--   2. Run supabase/add-admin-profile.sql to give that email a role profile.
-- The application never stores passwords or ships a hardcoded login.

grant usage on schema public to anon, authenticated;

grant select, insert, update, delete on table
  public.site_content,
  public.loan_applications,
  public.legacy_loan_applications,
  public.career_applications,
  public.admin_users,
  public.customer_users,
  public.contacts,
  public.complaints,
  public.partner_enquiries
to anon, authenticated;

alter table public.site_content enable row level security;
alter table public.loan_applications enable row level security;
alter table public.legacy_loan_applications enable row level security;
alter table public.career_applications enable row level security;
alter table public.admin_users enable row level security;
alter table public.customer_users enable row level security;
alter table public.contacts enable row level security;
alter table public.complaints enable row level security;
alter table public.partner_enquiries enable row level security;

alter table public.site_content replica identity full;
alter table public.loan_applications replica identity full;
alter table public.legacy_loan_applications replica identity full;
alter table public.career_applications replica identity full;
alter table public.admin_users replica identity full;
alter table public.customer_users replica identity full;
alter table public.contacts replica identity full;
alter table public.complaints replica identity full;
alter table public.partner_enquiries replica identity full;

create policy "Allow public access" on public.site_content for all to anon, authenticated using (true) with check (true);
create policy "Allow public access" on public.loan_applications for all to anon, authenticated using (true) with check (true);
create policy "Allow public access" on public.legacy_loan_applications for all to anon, authenticated using (true) with check (true);
create policy "Allow public access" on public.career_applications for all to anon, authenticated using (true) with check (true);
create policy "Allow public access" on public.admin_users for all to anon, authenticated using (true) with check (true);
create policy "Allow public access" on public.customer_users for all to anon, authenticated using (true) with check (true);
create policy "Allow public access" on public.contacts for all to anon, authenticated using (true) with check (true);
create policy "Allow public access" on public.complaints for all to anon, authenticated using (true) with check (true);
create policy "Allow public access" on public.partner_enquiries for all to anon, authenticated using (true) with check (true);

alter publication supabase_realtime add table public.site_content;
alter publication supabase_realtime add table public.loan_applications;
alter publication supabase_realtime add table public.legacy_loan_applications;
alter publication supabase_realtime add table public.career_applications;
alter publication supabase_realtime add table public.admin_users;
alter publication supabase_realtime add table public.customer_users;
alter publication supabase_realtime add table public.contacts;
alter publication supabase_realtime add table public.complaints;
alter publication supabase_realtime add table public.partner_enquiries;

insert into storage.buckets (id, name, public)
values ('documents', 'documents', true)
on conflict (id) do update set public = true;

drop policy if exists "Documents are publicly readable" on storage.objects;
create policy "Documents are publicly readable"
  on storage.objects for select
  using (bucket_id = 'documents');

drop policy if exists "Documents can be uploaded" on storage.objects;
create policy "Documents can be uploaded"
  on storage.objects for insert
  to anon, authenticated
  with check (bucket_id = 'documents');

drop policy if exists "Documents can be updated" on storage.objects;
create policy "Documents can be updated"
  on storage.objects for update
  to anon, authenticated
  using (bucket_id = 'documents')
  with check (bucket_id = 'documents');

drop policy if exists "Documents can be deleted" on storage.objects;
create policy "Documents can be deleted"
  on storage.objects for delete
  to anon, authenticated
  using (bucket_id = 'documents');
