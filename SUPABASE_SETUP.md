# Supabase setup

The website now uses **Supabase as the single database of record** for all
dynamic content and form submissions. The public site and the admin panel read
and write the same Supabase project.

- Website content (hero, about, products, policies, navbar, footer, images,
  branches, …) is stored in `site_content`.
- Applications, contacts, complaints, partner enquiries, career applications,
  customer accounts and staff accounts are stored in their own tables.
- Uploaded images and PDFs are stored in the public `documents` Storage bucket;
  only their public URLs / storage paths are saved in the database.

## 1. Create a Supabase project

1. Sign in at <https://supabase.com> and create a new project.
2. Open **Project Settings → API** and copy:
   - **Project URL**
   - **anon public** key

## 2. Configure the app

Copy `.env.example` to `.env` in the project root and fill in the values:

```bash
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key
```

Restart the dev server after changing `.env`.

> For static hosting without a build-time `.env`, you can instead set
> `window.__SUPABASE_CONFIG__ = { url: '...', anonKey: '...' }` before the app
> bundle loads (for example in `index.html`).

## 3. Create the database schema

Open **SQL Editor → New query** in Supabase, paste the whole of
[`supabase/schema.sql`](./supabase/schema.sql), and click **Run**.

This creates the tables, table-level grants and permissive RLS policies (see the
security note below), realtime publication entries, and the public `documents`
Storage bucket. The script is idempotent, so it is safe to run again if you
already created some tables — re-running it adds any missing grants/policies
without deleting data.

### If your project already has tables in a different shape

If the app logs errors such as `column loan_applications.data does not exist` or
`permission denied for table ...`, the existing tables were created by another
schema and `schema.sql` cannot repair them. Run
[`supabase/reset.sql`](./supabase/reset.sql) instead. It:

- drops and recreates the nine application tables in the shape the app expects,
- and applies the grants, RLS policies, realtime publication and `documents`
  bucket.

It does **not** create any login. Staff logins are created in Supabase Auth (see
step 4).

> ⚠️ `reset.sql` deletes those nine tables. The website stores nothing anywhere
> else, so export anything you need first (Supabase → Table Editor → Export, or
> `pg_dump`). The current tables are empty in most affected projects.

## 4. Start the app

```bash
npm run dev
```

On the first start the app imports any data still present in this browser's
`localStorage` into Supabase, then deletes those legacy keys. It does **not**
create any login: staff and customer logins are handled by **Supabase Auth**.

### Create the first staff login

1. Open **Supabase Dashboard → Authentication → Users → Add user**.
2. Enter the staff email and a password, and enable **Auto Confirm User**.
3. Run [`supabase/add-admin-profile.sql`](./supabase/add-admin-profile.sql)
   after replacing the placeholder email/name. This links that email to a
   `super_admin` role profile.
4. Open `/#/login` and sign in with that email and password.

There is no hardcoded account or default password. Additional staff logins are
created in **Authentication → Users**, then given a role in
**Admin → Accounts** (or by running the same SQL with a different email).

Customers register themselves at `/#/customer-register`; those accounts are
also Supabase Auth users.

## How syncing works

- On startup the app loads all content and collections into an in-memory cache.
- Every admin save writes to Supabase and updates the cache immediately.
- Supabase Realtime subscriptions push changes to every open tab; a 90-second
  poll is used as a fallback if Realtime is unavailable.
- The UI keeps its existing synchronous getters (`getHero()`, `getCompanyInfo()`,
  …) by reading from that cache.

If Supabase is **not** configured, the app still runs for local preview using
in-memory data only — nothing is persisted between reloads.

## Security note

Logins now use **Supabase Auth** — passwords are handled and hashed by Supabase,
never stored in the application tables, and there is no hardcoded account.

However, the data access layer still uses the Supabase anon key with permissive
RLS policies so the public site can read content and submit forms, and the
`documents` bucket is public. That means anyone with the anon key can read and
write the application tables directly.

For a production deployment with real customer information:

1. Tighten the RLS policies so authenticated users can only read/write their own
   rows, and content writes require a staff role.
2. Keep public form submissions behind a server or Supabase Edge Function.
3. Move staff role checks into a trusted layer (database function/claims) rather
   than relying only on the client-side profile lookup.
