// Supabase client for Ramaiah Capital.
//
// Configure the project with either Vite environment variables or the runtime
// config object (useful for static hosting):
//
//   VITE_SUPABASE_URL=https://<project-ref>.supabase.co
//   VITE_SUPABASE_ANON_KEY=<anon-key>
//
// or, before this module loads:
//
//   window.__SUPABASE_CONFIG__ = { url: '...', anonKey: '...' }
//
// Three clients are created against the same project:
//   * `supabase`            — anonymous data access (content, submissions, …)
//   * `adminAuthClient`     — Supabase Auth for the staff/admin portal
//   * `customerAuthClient`  — Supabase Auth for customers
//
// Staff and customer sessions use separate storage keys so signing in as a
// customer does not log the staff member out in the same browser, and vice
// versa. Supabase Auth manages both sessions.
import { createClient } from '@supabase/supabase-js';

const runtimeConfig =
  typeof window !== 'undefined' ? window.__SUPABASE_CONFIG__ || {} : {};

export const SUPABASE_URL = String(
  import.meta.env.VITE_SUPABASE_URL || runtimeConfig.url || ''
).trim().replace(/\/+$/, '');

export const SUPABASE_ANON_KEY = String(
  import.meta.env.VITE_SUPABASE_ANON_KEY || runtimeConfig.anonKey || ''
).trim();

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

const dataClientOptions = {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
};

// A dedicated storage key per portal keeps the two Supabase Auth sessions
// independent inside the same browser.
const authClientOptions = (storageKey) => ({
  auth: {
    storageKey,
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
  },
});

export const supabase = isSupabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, dataClientOptions)
  : null;

export const adminAuthClient = isSupabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, authClientOptions('rc-admin-auth'))
  : null;

export const customerAuthClient = isSupabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, authClientOptions('rc-customer-auth'))
  : null;

if (!isSupabaseConfigured && typeof window !== 'undefined') {
  console.warn(
    '[Supabase] Not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env, ' +
      'then run the SQL in supabase/schema.sql. The app will use in-memory data until then.'
  );
}

export default supabase;
