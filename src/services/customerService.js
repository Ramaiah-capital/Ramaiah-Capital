/**
 * Public customer/submission service.
 *
 * Form submissions (loan applications, contact enquiries, partner enquiries,
 * complaints, career applications) are stored in Supabase through the sync
 * layer. Customer accounts use Supabase Auth; `customer_users` only holds the
 * non-sensitive profile linked to the authenticated user.
 */

import { getCached, setCached, notifyUpdate } from './dataCache';
import { saveCollectionItem, replaceCollection, deleteCollectionItem, takeSupabaseResults } from './supabaseSync';
import { customerAuthClient, isSupabaseConfigured } from './supabase';
import { triggerSubmissionEmail } from './emailService';

const COLLECTIONS = {
  applications: 'loanApplications',
  contacts: 'contacts',
  partners: 'partnerEnquiries',
  complaints: 'complaints',
  careers: 'careerApplications',
  users: 'customerUsers',
};

const newId = () =>
  (typeof crypto !== 'undefined' && crypto.randomUUID)
    ? crypto.randomUUID()
    : String(Date.now());

const normalizeEmail = (value) => String(value || '').trim().toLowerCase();

// Profile resolved from the current Supabase Auth session.
let currentCustomer = null;

function read(collection) {
  const value = getCached(collection, []);
  return Array.isArray(value) ? value : [];
}

function push(collection, record) {
  const entry = {
    ...record,
    id: newId(),
    createdAt: new Date().toISOString(),
  };
  const list = [entry, ...read(collection)];
  setCached(collection, list);
  notifyUpdate();
  saveCollectionItem(collection, entry.id, entry, { insertOnly: true });
  return entry;
}

const rand = (n = 5) =>
  String(Math.floor(Math.random() * Math.pow(10, n))).padStart(n, "0");

export const makeApplicationRef = () => `RC-${new Date().getFullYear()}-${rand(5)}`;
export const makeComplaintRef = () => `RC-COMP-${rand(5)}`;

export const saveApplication = (d) => {
  const entry = push(COLLECTIONS.applications, { ...d, reference: makeApplicationRef() });
  triggerSubmissionEmail('loanApplication', entry).catch(() => {});
  return entry;
};
export const getApplications = () => read(COLLECTIONS.applications);

export const saveContact = (d, { sendEmail = true } = {}) => {
  const entry = push(COLLECTIONS.contacts, d);
  if (sendEmail) triggerSubmissionEmail('contact', entry).catch(() => {});
  return entry;
};
export const submitContact = async (d) => {
  const entry = saveContact(d, { sendEmail: false });
  await triggerSubmissionEmail('contact', entry).catch(() => {});
  await takeSupabaseResults();
  return entry;
};
export const getContacts = () => read(COLLECTIONS.contacts);

export const savePartnerEnquiry = (d, { sendEmail = true } = {}) => {
  const entry = push(COLLECTIONS.partners, d);
  if (sendEmail) triggerSubmissionEmail('partnerEnquiry', entry).catch(() => {});
  return entry;
};
export const submitPartnerEnquiry = async (d) => {
  const entry = savePartnerEnquiry(d, { sendEmail: false });
  await triggerSubmissionEmail('partnerEnquiry', entry).catch(() => {});
  await takeSupabaseResults();
  return entry;
};
export const getPartnerEnquiries = () => read(COLLECTIONS.partners);

/** Remove a partner enquiry from the cache and Supabase. */
export function deletePartnerEnquiry(id) {
  setCached(COLLECTIONS.partners, read(COLLECTIONS.partners).filter((item) => item.id !== id));
  notifyUpdate();
  deleteCollectionItem(COLLECTIONS.partners, id);
}

export const saveComplaint = (d, { sendEmail = true } = {}) => {
  const entry = push(COLLECTIONS.complaints, { ...d, reference: makeComplaintRef() });
  if (sendEmail) triggerSubmissionEmail('complaint', entry).catch(() => {});
  return entry;
};
export const submitComplaint = async (d) => {
  const entry = saveComplaint(d, { sendEmail: false });
  await triggerSubmissionEmail('complaint', entry).catch(() => {});
  await takeSupabaseResults();
  return entry;
};
export const getComplaints = () => read(COLLECTIONS.complaints);

/** Remove a contact enquiry from the cache and Supabase. */
export function deleteContact(id) {
  setCached(COLLECTIONS.contacts, read(COLLECTIONS.contacts).filter((item) => item.id !== id));
  notifyUpdate();
  deleteCollectionItem(COLLECTIONS.contacts, id);
}

/** Remove a complaint from the cache and Supabase. */
export function deleteComplaint(id) {
  setCached(COLLECTIONS.complaints, read(COLLECTIONS.complaints).filter((item) => item.id !== id));
  notifyUpdate();
  deleteCollectionItem(COLLECTIONS.complaints, id);
}

export const saveCareerApplication = (d) => push(COLLECTIONS.careers, d);
export const getCareerApplications = () => read(COLLECTIONS.careers);

/**
 * Find (or create) the profile row that belongs to a Supabase Auth user.
 * Credentials stay in Supabase Auth; only profile fields are written here.
 */
async function resolveCustomerProfile(authUser, fallback = {}) {
  if (!authUser) return null;

  const list = read(COLLECTIONS.users);
  const existing =
    list.find((user) => String(user.id) === String(authUser.id)) ||
    list.find((user) => normalizeEmail(user.email) === normalizeEmail(authUser.email));

  if (existing) return existing;

  const meta = authUser.user_metadata || {};
  const entry = {
    id: authUser.id,
    email: authUser.email,
    name: fallback.name || meta.name || [meta.firstName, meta.lastName].filter(Boolean).join(' '),
    firstName: fallback.firstName || meta.firstName || '',
    middleName: fallback.middleName || meta.middleName || '',
    lastName: fallback.lastName || meta.lastName || '',
    age: fallback.age ?? meta.age ?? '',
    mobile: fallback.mobile || meta.mobile || '',
    country: fallback.country || meta.country || '',
    state: fallback.state || meta.state || '',
    district: fallback.district || meta.district || '',
    taluk: fallback.taluk || meta.taluk || '',
    incomeSource: fallback.incomeSource || meta.incomeSource || '',
    createdAt: authUser.created_at || new Date().toISOString(),
  };

  setCached(COLLECTIONS.users, [entry, ...list]);
  notifyUpdate();
  await saveCollectionItem(COLLECTIONS.users, entry.id, entry);
  return entry;
}

/** Register a customer through Supabase Auth, then store the profile. */
export async function registerUser(d) {
  if (!isSupabaseConfigured || !customerAuthClient) {
    return { ok: false, error: 'Supabase is not configured. Please try again later.' };
  }

  const email = normalizeEmail(d.email);
  if (!email) {
    return { ok: false, error: 'An email address is required.' };
  }

  if (read(COLLECTIONS.users).some((user) => normalizeEmail(user.email) === email)) {
    return { ok: false, error: 'An account already exists with this email. Please login instead.' };
  }

  const emailRedirectTo =
    typeof window !== 'undefined' ? `${window.location.origin}/customer-login` : undefined;
  const { data, error } = await customerAuthClient.auth.signUp({
    email,
    password: d.password,
    options: {
      emailRedirectTo,
      data: {
        name: d.name,
        firstName: d.firstName,
        middleName: d.middleName,
        lastName: d.lastName,
        age: d.age,
        mobile: d.mobile,
        country: d.country,
        state: d.state,
        district: d.district,
        taluk: d.taluk,
        incomeSource: d.incomeSource,
      },
    },
  });

  if (error) {
    return {
      ok: false,
      error: error.message || 'Could not create the account. Please try again.',
    };
  }

  const profile = await resolveCustomerProfile(data.user, d);
  const requiresConfirmation = !data.session;

  if (data.session && profile) {
    currentCustomer = profile;
  }

  return {
    ok: true,
    user: profile,
    requiresConfirmation,
    message: requiresConfirmation
      ? 'Check your email to confirm your account, then log in.'
      : 'Account created successfully.',
  };
}

/** Log a customer in with Supabase Auth (email or previously registered mobile). */
export async function loginUser(identifier, password) {
  if (!isSupabaseConfigured || !customerAuthClient) {
    return { ok: false, error: 'Supabase is not configured. Please try again later.' };
  }

  let email = String(identifier || '').trim();
  if (!email.includes('@')) {
    const profile = read(COLLECTIONS.users).find(
      (user) => String(user.mobile) === email
    );
    if (!profile?.email) {
      return { ok: false, error: 'No account found with this mobile number. Please register.' };
    }
    email = profile.email;
  }

  const { data, error } = await customerAuthClient.auth.signInWithPassword({
    email: normalizeEmail(email),
    password,
  });

  if (error) {
    return { ok: false, error: 'Invalid email or password. Please try again.' };
  }

  const profile = await resolveCustomerProfile(data.user);
  currentCustomer = profile;
  return { ok: true, user: profile };
}

/** Restore the customer session on page load. */
export async function initializeCustomerAuth() {
  if (!isSupabaseConfigured || !customerAuthClient) {
    currentCustomer = null;
    return null;
  }

  const { data } = await customerAuthClient.auth.getSession();
  const authUser = data?.session?.user || null;
  if (!authUser) {
    currentCustomer = null;
    return null;
  }

  currentCustomer = await resolveCustomerProfile(authUser);
  return currentCustomer;
}

/** Sign the current customer out. */
export async function logoutUser() {
  currentCustomer = null;
  if (customerAuthClient) {
    await customerAuthClient.auth.signOut();
  }
}

export const getCurrentUser = () => currentCustomer;

export const clearAll = () => {
  Object.values(COLLECTIONS).forEach((name) => {
    setCached(name, []);
    replaceCollection(name, []);
  });
  currentCustomer = null;
  notifyUpdate();
};
