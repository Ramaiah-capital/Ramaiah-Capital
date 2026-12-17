// Supabase <-> in-memory cache bridge.
//
// Supabase is the database of record for the public website and the admin
// panel. The UI still reads synchronously from the cache in `dataCache.js`; this
// module hydrates that cache from Supabase on start-up, keeps it current with
// realtime subscriptions, and sends every write to Supabase.
//
// Existing browser data is imported once during the first configured start and
// then removed from the browser.

import { supabase, adminAuthClient, isSupabaseConfigured } from './supabase';

async function getDbClient() {
  if (!isSupabaseConfigured) return null;
  if (adminAuthClient) {
    try {
      const { data } = await adminAuthClient.auth.getSession();
      if (data?.session?.access_token) return adminAuthClient;
    } catch {
      // fall back to anon client
    }
  }
  return supabase;
}
import {
  getCached,
  setCached,
  removeCached,
  notifyUpdate,
} from './dataCache';

/** Keys stored in the `site_content` table (one row per key). */
export const CONTENT_KEYS = [
  'companyInfo',
  'hero',
  'quickActions',
  'aboutSection',
  'aboutPage',
  'whyChoose',
  'howItWorks',
  'ctaBanner',
  'loanProducts',
  'policies',
  'testimonials',
  'faqData',
  'careersPage',
  'navbar',
  'footer',
  'images',
  'branches',
  'emailNotifications',
  'emailNotificationLogs',
  'adminRoles',
  'grievanceRedressal',
  'seoMetaTags',
  'topManagement',
  'boardOfDirectors',
];

/**
 * Collection name -> Supabase table + the old localStorage key used for the
 * one-time import.
 */
export const COLLECTIONS = {
  loanApplications: {
    table: 'loan_applications',
    legacyLocalKey: 'loanApplications',
    sort: 'date',
  },
  legacyLoanApplications: {
    table: 'legacy_loan_applications',
    legacyLocalKey: 'rc_applications',
    sort: 'date',
  },
  careerApplications: {
    table: 'career_applications',
    legacyLocalKey: 'careerApplications',
    sort: 'date',
  },
  adminUsers: {
    table: 'admin_users',
    legacyLocalKey: 'rc_admin_users',
  },
  customerUsers: {
    table: 'customer_users',
    legacyLocalKey: 'rc_users',
  },
  contacts: {
    table: 'contacts',
    legacyLocalKey: 'rc_contacts',
    sort: 'date',
  },
  complaints: {
    table: 'complaints',
    legacyLocalKey: 'rc_complaints',
    sort: 'date',
  },
  partnerEnquiries: {
    table: 'partner_enquiries',
    legacyLocalKey: 'rc_partners',
    sort: 'date',
  },
};

const byDate = (a, b) => {
  const timeA = new Date(a?.submittedAt || a?.createdAt || 0).getTime();
  const timeB = new Date(b?.submittedAt || b?.createdAt || 0).getTime();
  return timeB - timeA;
};

const sortList = (list, sort) => (sort ? [...list].sort(byDate) : list);

const newId = () =>
  (typeof crypto !== 'undefined' && crypto.randomUUID)
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

/** Remove values Postgres/JSON cannot store (undefined, functions, symbols). */
const jsonSafe = (value) => {
  if (value === null) return null;
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(jsonSafe);
  if (typeof value === 'object') {
    const clean = {};
    Object.entries(value).forEach(([key, item]) => {
      if (item !== undefined && typeof item !== 'function') {
        clean[key] = jsonSafe(item);
      }
    });
    return clean;
  }
  if (typeof value === 'function' || value === undefined) return null;
  return value;
};

// Track writes so the admin Save button can report whether the data really
// reached Supabase instead of silently staying in memory.
const pendingWrites = [];

const trackWrite = (promise) => {
  const tracked = Promise.resolve(promise)
    .then(() => ({ ok: true }))
    .catch((error) => ({ ok: false, error }));
  pendingWrites.push(tracked);
  if (pendingWrites.length > 500) {
    pendingWrites.splice(0, pendingWrites.length - 500);
  }
  return tracked;
};

/** Return and clear all Supabase write results collected so far. */
export const takeSupabaseResults = () => Promise.all(pendingWrites.splice(0));

let startPromise = null;
let started = false;
let channel = null;
let pollTimer = null;

const tableRowsToList = (rows, config) => {
  const list = (rows || []).map((row) => ({
    ...(row.data || {}),
    id: row.data?.id ?? row.id,
  }));
  return sortList(list, config?.sort);
};

export async function refreshCollection(name) {
  const config = COLLECTIONS[name];
  if (!config || !supabase) return [];
  const client = (await getDbClient()) || supabase;
  const { data, error } = await client.from(config.table).select('id,data');
  if (error) throw error;
  const list = tableRowsToList(data, config);
  setCached(name, list);
  notifyUpdate();
  return list;
}

/**
 * Fetch a single page of rows from Supabase using `.range(from, to)` so large
 * collections don't have to pull every record when browsing pages.
 * Falls back to the cached array if Supabase is unavailable.
 */
export async function fetchPaginatedCollection(name, { page = 1, pageSize = 10 } = {}) {
  const safePageSize = Math.max(1, Number(pageSize) || 10);
  const safePage = Math.max(1, Number(page) || 1);
  const config = COLLECTIONS[name];

  if (!config || !isSupabaseConfigured || !supabase) {
    const cached = getCached(name, []);
    const all = Array.isArray(cached) ? sortList(cached, config?.sort) : [];
    const start = (safePage - 1) * safePageSize;
    return {
      items: all.slice(start, start + safePageSize),
      total: all.length,
      page: safePage,
      pageSize: safePageSize,
    };
  }

  const from = (safePage - 1) * safePageSize;
  const to = from + safePageSize - 1;
  const client = (await getDbClient()) || supabase;
  const { data, count, error } = await client
    .from(config.table)
    .select('id,data', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(from, to);

  if (error) {
    const cached = getCached(name, []);
    const all = Array.isArray(cached) ? sortList(cached, config?.sort) : [];
    return {
      items: all.slice(from, from + safePageSize),
      total: all.length,
      page: safePage,
      pageSize: safePageSize,
    };
  }

  const items = (data || []).map((row) => ({
    ...(row.data || {}),
    id: row.data?.id ?? row.id,
  }));

  return {
    items,
    total: typeof count === 'number' ? count : items.length,
    page: safePage,
    pageSize: safePageSize,
  };
}

async function hydrateSiteContent() {
  if (!supabase) return;
  try {
    const { data, error } = await supabase.from('site_content').select('key,data');
    if (error) {
      console.warn('[Supabase] Could not load website content:', error.message);
      return;
    }
    (data || []).forEach((row) => {
      if (row?.key) setCached(row.key, row.data);
    });
    notifyUpdate();
  } catch (reason) {
    console.warn('[Supabase] Could not load website content:', reason);
  }
}

async function hydrateCollections() {
  if (!supabase) return;
  const names = Object.keys(COLLECTIONS);
  const collectionResults = await Promise.allSettled(
    names.map((name) => supabase.from(COLLECTIONS[name].table).select('id,data'))
  );

  names.forEach((name, index) => {
    const result = collectionResults[index];
    if (!result || result.status !== 'fulfilled') {
      if (result?.status === 'rejected') {
        console.warn(`[Supabase] Could not load ${name}:`, result.reason);
      }
      return;
    }
    if (result.value.error) {
      console.warn(`[Supabase] Could not load ${name}:`, result.value.error.message);
      return;
    }
    setCached(name, tableRowsToList(result.value.data, COLLECTIONS[name]));
  });

  notifyUpdate();
}

async function hydrateFromSupabase() {
  if (!supabase) return;
  await Promise.allSettled([hydrateSiteContent(), hydrateCollections()]);
}

/**
 * One-time import of data that was previously stored in the browser.
 * Runs only when the corresponding Supabase row/table is empty.
 */
async function migrateBrowserData() {
  if (!supabase || typeof localStorage === 'undefined') return;

  // Fast exit: skip all network checks if no legacy browser data exists.
  const hasLegacyContent = CONTENT_KEYS.some((key) => Boolean(localStorage.getItem(key)));
  const hasLegacyCollections = Object.values(COLLECTIONS).some((cfg) =>
    Boolean(cfg.legacyLocalKey && localStorage.getItem(cfg.legacyLocalKey))
  );
  if (!hasLegacyContent && !hasLegacyCollections) return;

  try {
    const { data: existingContent, error } = await supabase
      .from('site_content')
      .select('key');
    if (error) throw error;

    const existingKeys = new Set((existingContent || []).map((row) => row.key));
    const contentRows = [];
    const migratedContentKeys = [];

    CONTENT_KEYS.forEach((key) => {
      if (existingKeys.has(key)) return;
      const raw = localStorage.getItem(key);
      if (!raw) return;
      try {
        contentRows.push({ key, data: jsonSafe(JSON.parse(raw)) });
        migratedContentKeys.push(key);
      } catch {
        // Ignore malformed legacy values.
      }
    });

    if (contentRows.length) {
      const { error: upsertError } = await supabase
        .from('site_content')
        .upsert(contentRows, { onConflict: 'key' });
      if (upsertError) throw upsertError;
      migratedContentKeys.forEach((key) => localStorage.removeItem(key));
      console.info(`[Supabase] Imported ${contentRows.length} content section(s).`);
    }

    for (const [name, config] of Object.entries(COLLECTIONS)) {
      const { count, error: countError } = await supabase
        .from(config.table)
        .select('id', { count: 'exact', head: true });
      // A missing table should not stop the rest of the import.
      if (countError) continue;
      if ((count || 0) > 0) continue;

      const raw = localStorage.getItem(config.legacyLocalKey);
      if (!raw) continue;

      let items;
      try {
        items = JSON.parse(raw);
      } catch {
        continue;
      }
      if (!Array.isArray(items) || !items.length) continue;

      const rows = await Promise.all(
        items
          .filter((item) => item && typeof item === 'object')
          .map(async (item) => {
            const id = String(item.id ?? newId());
            const data = { ...item, id };

            // Supabase Auth now owns credentials, so never import password
            // material from the old browser store into the profile tables.
            if (name === 'adminUsers' || name === 'customerUsers') {
              delete data.password;
              delete data.password_hash;
              delete data.passwordHash;
            }

            return { id, data: jsonSafe(data) };
          })
      );

      if (!rows.length) continue;

      const { error: insertError } = await supabase
        .from(config.table)
        .upsert(rows, { onConflict: 'id' });
      if (insertError) continue;

      localStorage.removeItem(config.legacyLocalKey);
      console.info(`[Supabase] Imported ${rows.length} ${name} record(s).`);
    }
  } catch (error) {
    console.warn('[Supabase] Browser data import skipped:', error?.message || error);
  }
}

function subscribeRealtime() {
  if (!supabase || channel) return;

  channel = supabase.channel('ramaiah-capital-sync');

  channel.on(
    'postgres_changes',
    { event: '*', schema: 'public', table: 'site_content' },
    (payload) => {
      if (payload.eventType === 'DELETE') {
        if (payload.old?.key) removeCached(payload.old.key);
      } else if (payload.new?.key) {
        setCached(payload.new.key, payload.new.data);
      }
      notifyUpdate();
    }
  );

  Object.entries(COLLECTIONS).forEach(([name, config]) => {
    channel.on(
      'postgres_changes',
      { event: '*', schema: 'public', table: config.table },
      () => {
        refreshCollection(name).catch((error) =>
          console.warn(`[Supabase] Could not refresh ${name}:`, error?.message || error)
        );
      }
    );
  });

  channel.subscribe((status) => {
    if (status === 'CHANNEL_ERROR') {
      console.warn('[Supabase] Realtime subscription failed. Add the tables to the supabase_realtime publication.');
    }
  });
}

/**
 * Start the Supabase sync. Safe to call more than once.
 * Resolves once the initial snapshot is loaded.
 */
export function startSupabaseSync() {
  if (started) return startPromise;
  started = true;

  startPromise = (async () => {
    if (!isSupabaseConfigured || !supabase) {
      // Keep the UI usable for local previews. Nothing is persisted.
      notifyUpdate();
      return;
    }

    try {
      await migrateBrowserData();
    } catch (error) {
      console.warn('[Supabase] Import failed:', error?.message || error);
    }

    // Only await public site_content so the Home page renders in 1 round-trip;
    // admin/submission collections hydrate in the background.
    try {
      await hydrateSiteContent();
    } catch (error) {
      console.warn('[Supabase] Initial load failed:', error?.message || error);
    }
    hydrateCollections().catch(() => {});

    // Startup seeding is not part of the next admin "Save All" result.
    takeSupabaseResults().catch(() => {});

    subscribeRealtime();

    // Realtime can be unavailable on older projects; refresh site_content on
    // tab focus/visibility and on a slow poll so public pages sync immediately.
    if (typeof window !== 'undefined') {
      let lastFocusSync = 0;
      const syncOnFocus = () => {
        if (document.visibilityState === 'hidden') return;
        const now = Date.now();
        if (now - lastFocusSync < 2000) return;
        lastFocusSync = now;
        supabase
          .from('site_content')
          .select('key,data')
          .then(({ data, error }) => {
            if (error || !Array.isArray(data)) return;
            data.forEach((row) => {
              if (row?.key) setCached(row.key, row.data);
            });
            notifyUpdate();
          })
          .catch(() => {});
      };
      window.addEventListener('focus', syncOnFocus);
      document.addEventListener('visibilitychange', syncOnFocus);
      pollTimer = window.setInterval(() => {
        hydrateFromSupabase().catch(() => {});
      }, 90000);
    }
  })();

  return startPromise;
}

export const whenSupabaseReady = () => startPromise || startSupabaseSync();

/** Stop polling/subscriptions (used only by tests/hot reload). */
export function stopSupabaseSync() {
  if (pollTimer) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
  if (channel && supabase) {
    supabase.removeChannel(channel);
    channel = null;
  }
}

/* ─── Writes ─────────────────────────────────────────────────────────────── */

/** Save one dynamic content value (JSON) to the `site_content` table. */
export function saveContentValue(key, value) {
  setCached(key, value);
  notifyUpdate();

  if (!isSupabaseConfigured || !supabase) {
    return Promise.resolve({ ok: true, localOnly: true });
  }

  return trackWrite(
    (async () => {
      const client = (await getDbClient()) || supabase;
      const { error } = await client
        .from('site_content')
        .upsert(
          { key, data: jsonSafe(value), updated_at: new Date().toISOString() },
          { onConflict: 'key' }
        );
      if (error) throw error;
    })()
  );
}

/** Delete content rows (used by the admin "reset" action). */
export function deleteContentValues(keys) {
  const list = Array.isArray(keys) ? keys : [];
  list.forEach((key) => removeCached(key));
  notifyUpdate();

  if (!isSupabaseConfigured || !supabase || !list.length) {
    return Promise.resolve({ ok: true, localOnly: true });
  }

  return trackWrite(
    (async () => {
      const client = (await getDbClient()) || supabase;
      const { error } = await client
        .from('site_content')
        .delete()
        .in('key', list);
      if (error) throw error;
    })()
  );
}

/** Create or update one record in a collection table. */
export function saveCollectionItem(name, id, data, { insertOnly = false } = {}) {
  const config = COLLECTIONS[name];
  if (!config) {
    console.warn(`[Supabase] Unknown collection: ${name}`);
    return Promise.resolve({ ok: false, error: new Error(`Unknown collection: ${name}`) });
  }

  const recordId = String(id ?? data?.id ?? newId());
  const record = { ...data, id: recordId };

  const current = getCached(name, []);
  const next = [
    record,
    ...(Array.isArray(current)
      ? current.filter((item) => String(item?.id) !== recordId)
      : []),
  ];
  setCached(name, sortList(next, config.sort));
  notifyUpdate();

  if (!isSupabaseConfigured || !supabase) {
    return Promise.resolve({ ok: true, localOnly: true });
  }

  return trackWrite(
    (async () => {
      const client = (await getDbClient()) || supabase;
      const row = {
        id: recordId,
        data: jsonSafe(record),
        updated_at: new Date().toISOString(),
      };
      const query = insertOnly
        ? client.from(config.table).insert(row)
        : client.from(config.table).upsert(row, { onConflict: 'id' });
      const { error } = await query;
      if (error) throw error;
    })()
  );
}

/** Delete one record from a collection table. */
export function deleteCollectionItem(name, id) {
  const config = COLLECTIONS[name];
  if (!config) {
    return Promise.resolve({ ok: false, error: new Error(`Unknown collection: ${name}`) });
  }

  const current = getCached(name, []);
  setCached(
    name,
    Array.isArray(current)
      ? current.filter((item) => String(item?.id) !== String(id))
      : []
  );
  notifyUpdate();

  if (!isSupabaseConfigured || !supabase) {
    return Promise.resolve({ ok: true, localOnly: true });
  }

  return trackWrite(
    (async () => {
      const client = (await getDbClient()) || supabase;
      const { error } = await client
        .from(config.table)
        .delete()
        .eq('id', String(id));
      if (error) throw error;
    })()
  );
}

/** Make a Supabase collection match the provided array (diff-based). */
export function replaceCollection(name, list) {
  const config = COLLECTIONS[name];
  if (!config) {
    return Promise.resolve({ ok: false, error: new Error(`Unknown collection: ${name}`) });
  }

  const items = Array.isArray(list)
    ? list.filter((item) => item && typeof item === 'object')
    : [];
  // Upserting the same id twice in one statement is rejected by Postgres, so
  // de-duplicate by id (last occurrence wins) before writing.
  const rowsById = new Map();
  items.forEach((item) => {
    const id = String(item.id ?? newId());
    rowsById.set(id, { id, data: jsonSafe({ ...item, id }) });
  });
  const rows = Array.from(rowsById.values());

  setCached(name, sortList(items, config.sort));
  notifyUpdate();

  if (!isSupabaseConfigured || !supabase) {
    return Promise.resolve({ ok: true, localOnly: true });
  }

  return trackWrite(
    (async () => {
      const client = (await getDbClient()) || supabase;
      const { data: existing, error: readError } = await client
        .from(config.table)
        .select('id');
      if (readError) throw readError;

      const wanted = new Set(rows.map((row) => row.id));
      const stale = (existing || [])
        .map((row) => row.id)
        .filter((id) => !wanted.has(id));

      if (rows.length) {
        const { error: upsertError } = await client
          .from(config.table)
          .upsert(rows, { onConflict: 'id' });
        if (upsertError) throw upsertError;
      }

      if (stale.length) {
        const { error: deleteError } = await client
          .from(config.table)
          .delete()
          .in('id', stale);
        if (deleteError) throw deleteError;
      }
    })()
  );
}
