/**
 * Staff/admin authentication and account profiles.
 *
 * Logins are handled entirely by Supabase Auth (`adminAuthClient`). The
 * `admin_users` table only stores the role/permission profile linked to an
 * authenticated user (by auth user id or by email). Passwords are never stored
 * in the application database and there is no hardcoded account.
 */

import { getCached, setCached, notifyUpdate } from './dataCache';
import {
  whenSupabaseReady,
  replaceCollection,
  refreshCollection,
  saveCollectionItem,
} from './supabaseSync';
import { adminAuthClient, supabase, isSupabaseConfigured } from './supabase';
import {
  PERMISSIONS,
  ROLES,
  DEFAULT_ROLE_PERMISSIONS,
} from './permissions';

export { PERMISSIONS, ROLES, DEFAULT_ROLE_PERMISSIONS };

const SESSION_UPDATED_EVENT = 'adminSessionUpdated';

// Resolved Supabase Auth user + role profile for this tab.
let currentAdmin = null;

const normalizeEmail = (value) => String(value || '').trim().toLowerCase();

/** Get all staff profiles from the current Supabase snapshot. */
export const getAdminUsers = () => {
  const users = getCached('adminUsers', []);
  return Array.isArray(users) ? users : [];
};

/** Replace the full staff profile collection in Supabase. */
const saveAdminUsers = async (users) => {
  setCached('adminUsers', users);
  notifyUpdate();
  const result = await replaceCollection('adminUsers', users);
  if (result && result.ok === false) {
    return { success: false, error: result.error?.message || 'Could not save staff profiles.' };
  }
  return { success: true };
};

const findProfile = (authUser) => {
  const users = getAdminUsers();
  const authId = String(authUser?.id || '');
  const email = normalizeEmail(authUser?.email);

  if (authId) {
    const byAuthId = users.find(
      (user) => String(user.authId || '') === authId || String(user.id) === authId
    );
    if (byAuthId) return byAuthId;
  }
  if (email) {
    const byEmail = users.find((user) => normalizeEmail(user.email) === email);
    if (byEmail) return byEmail;
  }
  return null;
};

/**
 * Remember the Supabase Auth user id on the profile the first time it is
 * matched by email. Future logins keep working even if the email changes.
 */
const bindAuthId = async (profile, authUser) => {
  if (!profile || !authUser?.id) return profile;
  if (String(profile.authId || '') === String(authUser.id)) return profile;

  const updated = { ...profile, authId: authUser.id };
  await saveCollectionItem('adminUsers', profile.id, updated);
  return updated;
};

const toSession = (profile) => ({
  id: profile.id,
  email: profile.email,
  name: profile.name,
  role: profile.role,
  permissions: profile.permissions || [],
  loginAt: new Date().toISOString(),
});

const applyCurrentAdmin = (profile) => {
  currentAdmin = profile ? toSession(profile) : null;
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(SESSION_UPDATED_EVENT));
  }
  return currentAdmin;
};

/** Get the currently authenticated staff profile for this browser. */
export const getCurrentAdminUser = () => currentAdmin;

async function fetchAdminUsersWithSession() {
  if (!isSupabaseConfigured || !adminAuthClient) return getAdminUsers();
  const { data, error } = await adminAuthClient.from('admin_users').select('id,data');
  if (error || !Array.isArray(data)) {
    throw error || new Error('Could not load staff profiles.');
  }
  const list = data.map((row) => ({ ...(row.data || {}), id: row.id }));
  setCached('adminUsers', list);
  notifyUpdate();
  return list;
}

/**
 * Restore the Supabase Auth session (if any) and resolve its staff profile.
 * Called on app start and by the auth listener.
 */
export async function initializeAdminAuth() {
  if (!isSupabaseConfigured || !adminAuthClient) {
    return applyCurrentAdmin(null);
  }

  await whenSupabaseReady();

  const { data } = await adminAuthClient.auth.getSession();
  const authUser = data?.session?.user || null;
  if (!authUser) return applyCurrentAdmin(null);

  try {
    await fetchAdminUsersWithSession();
  } catch {
    try {
      await refreshCollection('adminUsers');
    } catch {
      // Keep the hydrated snapshot if the refresh fails.
    }
  }

  const matched = findProfile(authUser);
  if (!matched || matched.isActive === false) {
    await adminAuthClient.auth.signOut();
    return applyCurrentAdmin(null);
  }

  const profile = await bindAuthId(matched, authUser);
  return applyCurrentAdmin(profile);
}

/** Authenticate a staff member with Supabase Auth (email + password). */
export async function authenticateAdmin(email, password) {
  if (!isSupabaseConfigured || !adminAuthClient) {
    return { success: false, error: 'Supabase Auth is not configured.' };
  }

  const normalizedEmail = normalizeEmail(email);
  const { data, error } = await adminAuthClient.auth.signInWithPassword({
    email: normalizedEmail,
    password,
  });

  if (error) {
    return { success: false, error: 'Invalid email or password' };
  }

  await whenSupabaseReady();
  try {
    await fetchAdminUsersWithSession();
  } catch {
    try {
      await refreshCollection('adminUsers');
    } catch {
      // Fall back to the hydrated snapshot.
    }
  }

  const matched = findProfile(data.user);
  if (!matched) {
    await adminAuthClient.auth.signOut();
    return {
      success: false,
      error:
        'This login is not linked to a staff profile. Ask an administrator to add it in Account Management.',
    };
  }
  if (matched.isActive === false) {
    await adminAuthClient.auth.signOut();
    return { success: false, error: 'This staff account has been disabled.' };
  }

  const profile = await bindAuthId(matched, data.user);
  const user = applyCurrentAdmin(profile);
  return { success: true, user };
}

/** Sign the current staff member out of Supabase Auth. */
export async function logoutAdmin() {
  applyCurrentAdmin(null);
  if (adminAuthClient) {
    await adminAuthClient.auth.signOut();
  }
  return { success: true };
}

/**
 * Create a staff role profile. The actual login must be created in
 * Supabase Dashboard → Authentication → Users with the same email.
 */
export const createAdminUser = async (userData, creatorId) => {
  const users = getAdminUsers();
  const email = normalizeEmail(userData.email);
  const name = String(userData.name || '').trim();
  const password = String(userData.password || '');

  if (!name || !email) {
    return { success: false, error: 'Name and email are required.' };
  }

  if (password && password.length < 6) {
    return { success: false, error: 'Password must be at least 6 characters.' };
  }

  if (users.some((user) => normalizeEmail(user.email) === email)) {
    return { success: false, error: 'A staff profile with this email already exists.' };
  }

  let authId = '';
  let authNote = '';
  if (password && isSupabaseConfigured && supabase) {
    const emailRedirectTo =
      typeof window !== 'undefined' ? `${window.location.origin}/admin/login` : undefined;
    const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { name },
        emailRedirectTo,
      },
    });

    if (signUpError) {
      const msg = signUpError.message || 'Could not create Supabase Auth login.';
      if (!msg.toLowerCase().includes('already registered')) {
        return { success: false, error: msg };
      }
      authNote = 'Login already existed in Supabase Auth; profile linked by email.';
    } else if (signUpData?.user?.id) {
      authId = signUpData.user.id;
      authNote = signUpData.session
        ? 'Account and login created successfully.'
        : 'Account created! If email confirmation is enabled in Supabase Auth, the user must verify their email before signing in.';
    }
  }

  const newUser = {
    id: (typeof crypto !== 'undefined' && crypto.randomUUID)
      ? crypto.randomUUID()
      : `staff-${Date.now()}`,
    ...(authId ? { authId } : {}),
    email: String(userData.email || '').trim(),
    name,
    role: userData.role,
    permissions:
      userData.permissions ||
      DEFAULT_ROLE_PERMISSIONS[userData.role] ||
      [],
    createdAt: new Date().toISOString(),
    createdBy: creatorId,
    isActive: true,
  };

  const result = await saveAdminUsers([...users, newUser]);
  if (result.success) {
    return { success: true, user: newUser, note: authNote };
  }
  return result;
};

/** Send a Supabase Auth password reset email to a staff member. */
export async function sendAdminPasswordReset(email) {
  const normalized = normalizeEmail(email);
  if (!normalized) {
    return { success: false, error: 'Valid email is required.' };
  }
  if (!isSupabaseConfigured || !adminAuthClient) {
    return { success: false, error: 'Supabase Auth is not configured.' };
  }
  const redirectTo =
    typeof window !== 'undefined' ? `${window.location.origin}/reset-password` : undefined;
  const { error } = await adminAuthClient.auth.resetPasswordForEmail(normalized, {
    redirectTo,
  });
  if (error) {
    return { success: false, error: error.message || 'Could not send reset email.' };
  }
  return { success: true };
}

/** Update the currently signed-in admin/staff member's password. */
export async function updateOwnAdminPassword(newPassword) {
  const pwd = String(newPassword || '');
  if (pwd.length < 6) {
    return { success: false, error: 'Password must be at least 6 characters.' };
  }
  if (!isSupabaseConfigured || !adminAuthClient) {
    return { success: false, error: 'Supabase Auth is not configured.' };
  }
  const { error } = await adminAuthClient.auth.updateUser({ password: pwd });
  if (error) {
    return { success: false, error: error.message || 'Could not update password.' };
  }
  return { success: true };
}

/** Update a staff profile (role/permissions/details). */
export const updateAdminUser = async (userId, updates) => {
  const users = getAdminUsers();
  const index = users.findIndex((user) => user.id === userId);

  if (index === -1) {
    return { success: false, error: 'User not found' };
  }

  if (
    updates.email &&
    users.find(
      (user) =>
        user.id !== userId &&
        normalizeEmail(user.email) === normalizeEmail(updates.email)
    )
  ) {
    return { success: false, error: 'Email already exists' };
  }

  // Passwords are owned by Supabase Auth and must not be written here.
  const { password, password_hash, passwordHash, ...rest } = updates;
  const next = {
    ...users[index],
    ...rest,
    updatedAt: new Date().toISOString(),
  };

  users[index] = next;
  const result = await saveAdminUsers(users);

  if (result.success) {
    if (currentAdmin && currentAdmin.id === userId) {
      applyCurrentAdmin(next);
    }
    return { success: true, user: next };
  }

  return result;
};

/** Remove a staff profile (the Supabase Auth login remains). */
export const deleteAdminUser = async (userId) => {
  const users = getAdminUsers();
  const filteredUsers = users.filter((user) => user.id !== userId);

  if (filteredUsers.length === users.length) {
    return { success: false, error: 'User not found' };
  }

  // Never delete the last super admin.
  const remainingSuperAdmins = filteredUsers.filter(
    (user) => user.role === ROLES.SUPER_ADMIN
  );
  if (remainingSuperAdmins.length === 0) {
    return { success: false, error: 'Cannot delete the last super admin' };
  }

  return saveAdminUsers(filteredUsers);
};

/** Toggle a user's active status. */
export const toggleUserStatus = async (userId) => {
  const users = getAdminUsers();
  const user = users.find((candidate) => candidate.id === userId);

  if (!user) {
    return { success: false, error: 'User not found' };
  }

  user.isActive = !user.isActive;
  user.updatedAt = new Date().toISOString();

  return saveAdminUsers(users);
};

/** Update a user's permissions. */
export const updateUserPermissions = (userId, permissions) => {
  return updateAdminUser(userId, { permissions });
};

/** Check whether a user has a permission. */
export const hasPermission = (user, permission) => {
  if (!user) return false;
  if (user.role === ROLES.SUPER_ADMIN) return true;
  if (!Array.isArray(user.permissions)) return false;
  return user.permissions.includes(permission);
};

/** Check whether a user has any of the given permissions. */
export const hasAnyPermission = (user, permissions) => {
  if (!user || !user.permissions) return false;
  return permissions.some((permission) => user.permissions.includes(permission));
};

/** Check whether a user is a super admin. */
export const isSuperAdmin = (user) => {
  return user && user.role === ROLES.SUPER_ADMIN;
};
