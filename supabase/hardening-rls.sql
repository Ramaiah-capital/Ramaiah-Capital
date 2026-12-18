-- Ramaiah Capital — Production Row-Level Security (RLS) Hardening
--
-- Run this entire script in the Supabase SQL Editor (New query -> Paste -> Run).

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

-- site_content
drop policy if exists "Allow public access" on public.site_content;
drop policy if exists "Public read non-sensitive content" on public.site_content;
drop policy if exists "Admin write site content" on public.site_content;
create policy "Public read non-sensitive content" on public.site_content for select to anon, authenticated using (key not in ('emailNotifications', 'emailNotificationLogs') or public.is_active_admin());
create policy "Admin write site content" on public.site_content for all to authenticated using (public.is_active_admin()) with check (public.is_active_admin());

-- loan_applications
drop policy if exists "Allow public access" on public.loan_applications;
drop policy if exists "Public can submit" on public.loan_applications;
drop policy if exists "Admin manage submissions" on public.loan_applications;
create policy "Public can submit" on public.loan_applications for insert to anon, authenticated with check (true);
create policy "Admin manage submissions" on public.loan_applications for all to authenticated using (public.is_active_admin()) with check (public.is_active_admin());

-- legacy_loan_applications
drop policy if exists "Allow public access" on public.legacy_loan_applications;
drop policy if exists "Public can submit" on public.legacy_loan_applications;
drop policy if exists "Admin manage submissions" on public.legacy_loan_applications;
create policy "Public can submit" on public.legacy_loan_applications for insert to anon, authenticated with check (true);
create policy "Admin manage submissions" on public.legacy_loan_applications for all to authenticated using (public.is_active_admin()) with check (public.is_active_admin());

-- career_applications
drop policy if exists "Allow public access" on public.career_applications;
drop policy if exists "Public can submit" on public.career_applications;
drop policy if exists "Admin manage submissions" on public.career_applications;
create policy "Public can submit" on public.career_applications for insert to anon, authenticated with check (true);
create policy "Admin manage submissions" on public.career_applications for all to authenticated using (public.is_active_admin()) with check (public.is_active_admin());

-- contacts
drop policy if exists "Allow public access" on public.contacts;
drop policy if exists "Public can submit" on public.contacts;
drop policy if exists "Admin manage submissions" on public.contacts;
create policy "Public can submit" on public.contacts for insert to anon, authenticated with check (true);
create policy "Admin manage submissions" on public.contacts for all to authenticated using (public.is_active_admin()) with check (public.is_active_admin());

-- complaints
drop policy if exists "Allow public access" on public.complaints;
drop policy if exists "Public can submit" on public.complaints;
drop policy if exists "Admin manage submissions" on public.complaints;
create policy "Public can submit" on public.complaints for insert to anon, authenticated with check (true);
create policy "Admin manage submissions" on public.complaints for all to authenticated using (public.is_active_admin()) with check (public.is_active_admin());

-- partner_enquiries
drop policy if exists "Allow public access" on public.partner_enquiries;
drop policy if exists "Public can submit" on public.partner_enquiries;
drop policy if exists "Admin manage submissions" on public.partner_enquiries;
create policy "Public can submit" on public.partner_enquiries for insert to anon, authenticated with check (true);
create policy "Admin manage submissions" on public.partner_enquiries for all to authenticated using (public.is_active_admin()) with check (public.is_active_admin());

-- admin_users
drop policy if exists "Allow public access" on public.admin_users;
drop policy if exists "Authenticated read own staff profile" on public.admin_users;
drop policy if exists "Admin manage staff profiles" on public.admin_users;
create policy "Authenticated read own staff profile" on public.admin_users for select to authenticated using ((data->>'authId') = auth.uid()::text or lower(coalesce(data->>'email', '')) = lower(coalesce(auth.jwt()->>'email', '')));
create policy "Admin manage staff profiles" on public.admin_users for all to authenticated using (public.is_active_admin()) with check (public.is_active_admin());

-- customer_users
drop policy if exists "Allow public access" on public.customer_users;
drop policy if exists "Authenticated manage customer profiles" on public.customer_users;
create policy "Authenticated manage customer profiles" on public.customer_users for all to authenticated using (public.is_active_admin() or id = auth.uid()::text) with check (public.is_active_admin() or id = auth.uid()::text);

-- ─── Secure RPCs for public form email delivery (without exposing admin tables) ─
create or replace function public.get_public_email_settings()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select data from public.site_content where key = 'emailNotifications' limit 1;
$$;

create or replace function public.get_notification_recipients(permission_key text)
returns text[]
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(array_agg(distinct (au.data->>'email')), '{}'::text[])
  from public.admin_users au
  where coalesce((au.data->>'isActive')::boolean, true) = true
    and coalesce(au.data->>'status', 'active') = 'active'
    and coalesce(au.data->>'email', '') <> ''
    and (au.data->'permissions') ? permission_key;
$$;

create or replace function public.append_email_log(entry jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  current_logs jsonb;
  next_logs jsonb;
begin
  select coalesce(data, '[]'::jsonb) into current_logs from public.site_content where key = 'emailNotificationLogs';
  if jsonb_typeof(current_logs) <> 'array' then
    current_logs := '[]'::jsonb;
  end if;
  next_logs := (
    select coalesce(jsonb_agg(elem), '[]'::jsonb)
    from (
      select elem from jsonb_array_elements(jsonb_build_array(entry) || current_logs) with ordinality as t(elem, ord)
      order by ord
      limit 50
    ) s
  );
  insert into public.site_content (key, data, updated_at)
  values ('emailNotificationLogs', next_logs, now())
  on conflict (key) do update set data = excluded.data, updated_at = excluded.updated_at;
end;
$$;

grant execute on function public.get_public_email_settings() to anon, authenticated;
grant execute on function public.get_notification_recipients(text) to anon, authenticated;
grant execute on function public.append_email_log(jsonb) to anon, authenticated;
