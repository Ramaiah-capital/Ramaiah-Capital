# Firebase Firestore setup (deprecated)

> This project no longer uses Firebase/Firestore. All dynamic content and form
> submissions are now stored in **Supabase**. See
> [`SUPABASE_SETUP.md`](./SUPABASE_SETUP.md) and
> [`supabase/schema.sql`](./supabase/schema.sql). The notes below are kept only
> for historical reference.

The project was previously wired to Firestore in the browser. The Firebase project in the
provided config currently reports:

`Firestore (default) database not found`

That means the Firestore database has not been created yet.

## One-time setup

1. Open https://console.firebase.google.com/
2. Select project **ramaiah-capital-b550c**
3. Go to **Build → Firestore Database**
4. Click **Create database**
5. Choose **Start in test mode** for local development
6. Choose a location (for example `asia-south1`) and finish

## Rules

A prototype rules file is included at `firestore.rules`. It currently allows
public read/write because this site does not use Firebase Authentication yet.

Deploy it after creating the database:

```bash
firebase deploy --only firestore:rules
```

Or paste the rules into **Firestore Database → Rules** in the console and
publish.

## What is stored in Firestore

- `website/content` — all admin-managed site content (hero, navbar, products, policies, images, branches, etc.)
- `loanApplications` — public loan applications
- `legacyLoanApplications` — older/demo loan application records
- `careerApplications` — career application metadata
- `adminUsers` — staff/admin accounts
- `customerUsers` — customer accounts
- `contacts`, `complaints`, `partnerEnquiries` — public form submissions

## Important notes

- `localStorage` is kept as an offline cache, so the existing synchronous UI
  keeps working while Firestore live listeners update it.
- Resume/PDF uploads remain in the browser's IndexedDB because Firestore
  documents have a 1 MB limit. Use Firebase Storage if resumes must follow the
  application to other devices.
- The rules must be secured before production. Public write rules are only for
  development/prototype use.
