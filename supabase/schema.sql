-- Ramaiah Capital — Supabase schema
--
-- Run this once in the Supabase SQL Editor (Project → SQL Editor → New query).
-- It creates:
--   * site_content          — one JSON row per dynamic content section
--   * one table per collection (applications, users, enquiries, ...)
--   * permissive RLS policies (the app has no Supabase Auth; see the note below)
--   * realtime publication entries
--   * the public `documents` Storage bucket and its policies
--
-- NOTE ON SECURITY
-- The frontend authenticates staff/customers itself and talks to Supabase with
-- the public anon key, so these policies allow anonymous read/write. That makes
-- the data publicly reachable by anyone who has the key. This matches the
-- previous browser-only design but is NOT appropriate for sensitive production
-- data. For production, move authentication and writes behind a server or
-- Supabase Edge Functions and tighten these policies.

-- ─── Dynamic content ────────────────────────────────────────────────────────
create table if not exists public.site_content (
  key         text primary key,
  data        jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now()
);

-- ─── Collections ────────────────────────────────────────────────────────────
create table if not exists public.loan_applications (
  id          text primary key,
  data        jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.legacy_loan_applications (
  id          text primary key,
  data        jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.career_applications (
  id          text primary key,
  data        jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.admin_users (
  id          text primary key,
  data        jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.customer_users (
  id          text primary key,
  data        jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.contacts (
  id          text primary key,
  data        jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.complaints (
  id          text primary key,
  data        jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.partner_enquiries (
  id          text primary key,
  data        jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ─── Row Level Security ─────────────────────────────────────────────────────
-- Enable RLS and add a permissive policy on every application table.
-- The public API roles also need table-level privileges; RLS policies alone do
-- not grant access, so both grants and policies are applied below.
grant usage on schema public to anon, authenticated;

do $$
declare
  t text;
begin
  foreach t in array array[
    'site_content',
    'loan_applications',
    'legacy_loan_applications',
    'career_applications',
    'admin_users',
    'customer_users',
    'contacts',
    'complaints',
    'partner_enquiries'
  ]
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I replica identity full', t);
    execute format(
      'grant select, insert, update, delete on table public.%I to anon, authenticated',
      t
    );
    execute format('drop policy if exists "Allow public access" on public.%I', t);
    execute format(
      'create policy "Allow public access" on public.%I for all to anon, authenticated using (true) with check (true)',
      t
    );
  end loop;
end $$;

-- ─── Realtime ───────────────────────────────────────────────────────────────
-- Publish the tables so the public site and admin panel update live.
do $$
declare
  t text;
begin
  foreach t in array array[
    'site_content',
    'loan_applications',
    'legacy_loan_applications',
    'career_applications',
    'admin_users',
    'customer_users',
    'contacts',
    'complaints',
    'partner_enquiries'
  ]
  loop
    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

-- ─── Storage ────────────────────────────────────────────────────────────────
-- Public `documents` bucket for uploaded images and PDFs.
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
