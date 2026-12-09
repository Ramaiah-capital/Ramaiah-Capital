/**
 * Supabase Storage helpers.
 *
 * Images and PDFs used to be embedded as base64/data URLs (or kept in IndexedDB
 * in the browser). They are now uploaded to the Supabase Storage `documents`
 * bucket and only the public URL/path is stored in database rows.
 *
 * When Supabase is not configured the helpers fall back to data URLs so the UI
 * can still be previewed locally.
 */

import { supabase, isSupabaseConfigured } from './supabase';
import { optimizeImageForStorage } from '../utils/image';

export const STORAGE_BUCKET = 'documents';

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB
const ALLOWED_UPLOAD_TYPES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/png',
  'image/jpeg',
  'image/webp',
]);
const ALLOWED_UPLOAD_EXTS = /\.(pdf|doc|docx|png|jpe?g|webp)$/i;

const metadata = new Map();

const safeName = (name, fallback = 'file') => {
  const base = String(name || fallback)
    .replace(/\\/g, '/')
    .split('/')
    .pop()
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return base || fallback;
};

const newId = () =>
  (typeof crypto !== 'undefined' && crypto.randomUUID)
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

const readAsDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Could not read that file.'));
    reader.readAsDataURL(file);
  });

export const rememberFile = (path, info) => {
  if (path) metadata.set(path, { ...(metadata.get(path) || {}), ...info, id: path });
};

export const getRememberedFile = (path) => (path ? metadata.get(path) || null : null);

export const getStorageUrl = (path) => {
  if (!path) return '';
  if (/^(https?:|data:|blob:)/i.test(path)) return path;
  if (!isSupabaseConfigured || !supabase) return '';
  const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(path);
  return data?.publicUrl || '';
};

/**
 * Upload a Blob/File to the storage bucket. Returns the storage path.
 * If `existingPath` is supplied the same object is replaced.
 */
export async function uploadToStorage(file, folder = 'uploads', existingPath = '') {
  if (!file) throw new Error('No file was provided.');
  if (typeof file.size === 'number' && file.size > MAX_UPLOAD_BYTES) {
    throw new Error('File exceeds the 10 MB upload limit.');
  }
  const hasAllowedMime = file.type && ALLOWED_UPLOAD_TYPES.has(file.type);
  const hasAllowedExt = file.name && ALLOWED_UPLOAD_EXTS.test(file.name);
  if (!hasAllowedMime && !hasAllowedExt) {
    throw new Error('Unsupported file type. Only PDF, DOC, DOCX, PNG, JPG, and WEBP files are allowed.');
  }
  if (!isSupabaseConfigured || !supabase) {
    return readAsDataUrl(file);
  }

  const reusable =
    existingPath && !/^(https?:|data:|blob:)/i.test(existingPath) ? existingPath : '';
  const path =
    reusable ||
    `${folder}/${Date.now()}-${newId()}-${safeName(file.name, 'file')}`;

  const { error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(path, file, {
      cacheControl: '3600',
      upsert: Boolean(reusable),
      contentType: file.type || 'application/octet-stream',
    });

  if (error) throw new Error(error.message || 'Could not upload the file.');

  rememberFile(path, {
    name: file.name,
    type: file.type || '',
    size: file.size || 0,
  });

  return path;
}

/** Upload an image after resizing/compressing it. Returns the public URL. */
export async function uploadImage(file) {
  if (!file) throw new Error('No image was provided.');
  const dataUrl = await optimizeImageForStorage(file);

  if (!isSupabaseConfigured || !supabase) return dataUrl;

  const response = await fetch(dataUrl);
  const blob = await response.blob();
  const extension = blob.type === 'image/png'
    ? 'png'
    : blob.type === 'image/gif'
      ? 'gif'
      : blob.type === 'image/webp'
        ? 'webp'
        : 'jpg';
  const upload = new File([blob], `${newId()}.${extension}`, { type: blob.type });
  const path = await uploadToStorage(upload, 'images');
  return getStorageUrl(path);
}

export async function deleteStorageFile(path) {
  if (!path || /^(https?:|data:|blob:)/i.test(path)) return;
  if (!isSupabaseConfigured || !supabase) return;
  const { error } = await supabase.storage.from(STORAGE_BUCKET).remove([path]);
  if (error) throw new Error(error.message || 'Could not delete the file.');
  metadata.delete(path);
}

export { readAsDataUrl };
