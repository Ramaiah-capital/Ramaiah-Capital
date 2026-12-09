-- Ramaiah Capital — Production Row-Level Security (RLS) Hardening
--
-- Run this entire script in the Supabase SQL Editor before going live.
-- It replaces the permissive development policies in `schema.sql` with
-- least-privilege policies:
--   1. Public (`anon`) can read public `site_content` (excluding sensitive
--      email config/logs) and can INSERT public form submissions only.
--   2. Only authenticated Supabase users with an active `admin_users` profile
--      can read/manage customer submissions, staff profiles, or site content.

create or replace function public.is_active_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_users au
    where (
      (au.data->>'authId') = auth.uid()::text
      or lower(coalesce(au.data->>'email', '')) = lower(coalesce(auth.jwt()->>'email', ''))
    )
    and coalesce(au.data->>'status', 'active') = 'active'
    and coalesce((au.data->>'isActive')::boolean, true) = true
  );
$$;

-- ─── site_content ────────────────────────────────────────────────────────────
drop policy if exists "Allow public access" on public.site_content;
drop policy if exists "Public read non-sensitive content" on public.site_content;
drop policy if exists "Admin write site content" on public.site_content;

create policy "Public read non-sensitive content"
  on public.site_content
  for select
  to anon, authenticated
  using (
    key not in ('emailNotifications', 'emailNotificationLogs')
    or public.is_active_admin()
  );

create policy "Admin write site content"
  on public.site_content
  for all
  to authenticated
  using (public.is_active_admin())
  with check (public.is_active_admin());

-- ─── loan_applications ───────────────────────────────────────────────────────
drop policy if exists "Allow public access" on public.loan_applications;
drop policy if exists "Public can submit" on public.loan_applications;
drop policy if exists "Admin manage submissions" on public.loan_applications;

create policy "Public can submit"
  on public.loan_applications for insert to anon, authenticated with check (true);
create policy "Admin manage submissions"
  on public.loan_applications for all to authenticated
  using (public.is_active_admin()) with check (public.is_active_admin());

-- ─── legacy_loan_applications ────────────────────────────────────────────────
drop policy if exists "Allow public access" on public.legacy_loan_applications;
drop policy if exists "Public can submit" on public.legacy_loan_applications;
drop policy if exists "Admin manage submissions" on public.legacy_loan_applications;

create policy "Public can submit"
  on public.legacy_loan_applications for insert to anon, authenticated with check (true);
create policy "Admin manage submissions"
  on public.legacy_loan_applications for all to authenticated
  using (public.is_active_admin()) with check (public.is_active_admin());

-- ─── career_applications ─────────────────────────────────────────────────────
drop policy if exists "Allow public access" on public.career_applications;
drop policy if exists "Public can submit" on public.career_applications;
drop policy if exists "Admin manage submissions" on public.career_applications;

create policy "Public can submit"
  on public.career_applications for insert to anon, authenticated with check (true);
create policy "Admin manage submissions"
  on public.career_applications for all to authenticated
  using (public.is_active_admin()) with check (public.is_active_admin());

-- ─── contacts ────────────────────────────────────────────────────────────────
drop policy if exists "Allow public access" on public.contacts;
drop policy if exists "Public can submit" on public.contacts;
drop policy if exists "Admin manage submissions" on public.contacts;

create policy "Public can submit"
  on public.contacts for insert to anon, authenticated with check (true);
create policy "Admin manage submissions"
  on public.contacts for all to authenticated
  using (public.is_active_admin()) with check (public.is_active_admin());

-- ─── complaints ──────────────────────────────────────────────────────────────
drop policy if exists "Allow public access" on public.complaints;
drop policy if exists "Public can submit" on public.complaints;
drop policy if exists "Admin manage submissions" on public.complaints;

create policy "Public can submit"
  on public.complaints for insert to anon, authenticated with check (true);
create policy "Admin manage submissions"
  on public.complaints for all to authenticated
  using (public.is_active_admin()) with check (public.is_active_admin());

-- ─── partner_enquiries ───────────────────────────────────────────────────────
drop policy if exists "Allow public access" on public.partner_enquiries;
drop policy if exists "Public can submit" on public.partner_enquiries;
drop policy if exists "Admin manage submissions" on public.partner_enquiries;

create policy "Public can submit"
  on public.partner_enquiries for insert to anon, authenticated with check (true);
create policy "Admin manage submissions"
  on public.partner_enquiries for all to authenticated
  using (public.is_active_admin()) with check (public.is_active_admin());

-- ─── admin_users (authenticated admins only) ─────────────────────────────────
drop policy if exists "Allow public access" on public.admin_users;
drop policy if exists "Admin manage staff profiles" on public.admin_users;

create policy "Admin manage staff profiles"
  on public.admin_users
  for all
  to authenticated
  using (public.is_active_admin())
  with check (public.is_active_admin());

-- ─── customer_users (authenticated only) ─────────────────────────────────────
drop policy if exists "Allow public access" on public.customer_users;
drop policy if exists "Authenticated manage customer profiles" on public.customer_users;

create policy "Authenticated manage customer profiles"
  on public.customer_users
  for all
  to authenticated
  using (public.is_active_admin() or id = auth.uid()::text)
  with check (public.is_active_admin() or id = auth.uid()::text);
