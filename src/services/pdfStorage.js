/**
 * PDF/document storage.
 *
 * Files are uploaded to the Supabase Storage `documents` bucket and only the
 * storage path (`pdfId`) is saved with the section/career record. When Supabase
 * is not configured the upload helper returns a data URL so local previews keep
 * working.
 *
 * The public API is unchanged from the old IndexedDB implementation:
 *   savePdfBlob(file, existingId, name) -> id
 *   getPdfRecord(id) -> { id, name, type, size, url }
 *   getPdfUrl(id) -> url string
 *   deletePdf(id) -> Promise<void>
 */

import {
  uploadToStorage,
  getStorageUrl,
  deleteStorageFile,
  rememberFile,
  getRememberedFile,
} from './storageService';

const newId = () =>
  (typeof crypto !== 'undefined' && crypto.randomUUID)
    ? crypto.randomUUID()
    : `pdf_${Date.now()}_${Math.random().toString(36).slice(2)}`;

/** Upload a PDF/Word file to Supabase Storage (or return a data URL locally). */
export async function savePdfBlob(file, existingId, name) {
  if (!file) throw new Error('No file was provided.');

  const id = await uploadToStorage(file, 'pdfs', existingId || '');
  rememberFile(id, {
    name: name || file.name || 'document.pdf',
    fileName: file.name || name || 'document.pdf',
    type: file.type || 'application/pdf',
    size: file.size || 0,
  });
  return id;
}

/** Metadata for a stored file. The binary itself lives in Supabase Storage. */
export async function getPdfRecord(id) {
  if (!id) return null;

  const remembered = getRememberedFile(id) || {};
  const url = getStorageUrl(id);

  return {
    id,
    name: remembered.name || remembered.fileName || '',
    fileName: remembered.fileName || remembered.name || '',
    type: remembered.type || 'application/pdf',
    size: remembered.size || 0,
    url,
    // Kept for backwards compatibility with callers that expected a Blob.
    blob: null,
  };
}

/** Public URL for a stored file ('' when it cannot be resolved). */
export async function getPdfUrl(id) {
  if (!id) return '';
  const record = await getPdfRecord(id);
  return record?.url || '';
}

/** Delete a stored file. */
export async function deletePdf(id) {
  if (!id) return;
  await deleteStorageFile(id);
}

export { newId };
