-- Ramaiah Capital - add a staff role profile
--
-- Supabase Auth owns the login. This script only links an existing auth user's
-- email to a role so the staff portal will let them in.
--
-- STEP 1
--   Supabase Dashboard -> Authentication -> Users -> Add user
--   Enter the email and password, and enable "Auto Confirm User".
--
-- STEP 2
--   Replace the email and name below, then run this whole file in SQL Editor.
--
-- The login email must match exactly (case-insensitive). No password is stored
-- in this table.

insert into public.admin_users (id, data)
values (
  'staff-' || lower('you@example.com'),
  jsonb_build_object(
    'id', 'staff-' || lower('you@example.com'),
    'email', lower('you@example.com'),
    'name', 'Your Name',
    'role', 'super_admin',
    'permissions', '["dashboard","company_info","hero_section","quick_actions","about_section","about_page","why_choose","how_it_works","cta_banner","loan_products","policies","testimonials","loan_applications","faq","careers","navbar","branches","footer","images","account_management"]'::jsonb,
    'createdAt', to_jsonb(now()),
    'createdBy', 'setup',
    'isActive', true
  )
)
on conflict (id) do update set data = excluded.data;

-- To verify:
-- select id, data->>'email' as email, data->>'role' as role
-- from public.admin_users;

-- If you previously ran the old reset script, it created a placeholder profile
-- for admin@ramaiahcapital.com. You can remove it if you are using a different
-- email:
-- delete from public.admin_users where id = 'default-super-admin';
