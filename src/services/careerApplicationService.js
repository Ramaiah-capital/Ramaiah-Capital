import { getCached, setCached, notifyUpdate } from './dataCache';
import { saveCollectionItem, replaceCollection } from './supabaseSync';
import { savePdfBlob } from './pdfStorage';
import { triggerSubmissionEmail } from './emailService';

const STORAGE_KEY = 'careerApplications';
const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024;

const allowedExtensions = ['.pdf', '.doc', '.docx'];

const read = () => {
  const value = getCached(STORAGE_KEY, []);
  return Array.isArray(value) ? value : [];
};

export const getCareerApplications = () => read();

export const saveCareerApplications = (applications) => {
  const list = Array.isArray(applications) ? applications : [];
  setCached(STORAGE_KEY, list);
  notifyUpdate();
  replaceCollection('careerApplications', list);
};

export const updateCareerApplication = (id, patch) => {
  const applications = read();
  const updated = applications.map(app => app.id === id ? { ...app, ...patch } : app);
  const record = updated.find(app => app.id === id) || null;
  // saveCollectionItem updates the cache for this one record and upserts only
  // that row, so there is no need to rewrite the whole collection.
  if (record) saveCollectionItem('careerApplications', id, record);
  return record;
};

export const validateAttachment = (file) => {
  if (!file) return 'Please attach your resume.';
  const name = (file.name || '').toLowerCase();
  const type = (file.type || '').toLowerCase();
  const isDoc = allowedExtensions.some(ext => name.endsWith(ext))
    || type === 'application/pdf'
    || type === 'application/msword'
    || type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  if (!isDoc) return 'Please upload a PDF or Word document.';
  if (file.size > MAX_ATTACHMENT_BYTES) return 'Attachment must be under 5 MB.';
  return '';
};

export const submitCareerApplication = async (job, form, file) => {
  const error = validateAttachment(file);
  if (error) throw new Error(error);

  const attachmentId = await savePdfBlob(file, null, file.name);
  const record = {
    id: crypto.randomUUID?.() || `career_${Date.now()}`,
    jobId: job?.id || '',
    jobTitle: job?.title || '',
    jobCategory: job?.category || '',
    fullName: form.fullName?.trim() || '',
    email: form.email?.trim() || '',
    phone: form.phone?.trim() || '',
    experience: form.experience?.trim() || '',
    location: form.location?.trim() || '',
    attachmentId,
    attachmentName: file.name,
    attachmentSize: file.size,
    status: 'new',
    submittedAt: new Date().toISOString(),
  };

  // saveCollectionItem both updates the cache and upserts this single row.
  // Do not also call saveCareerApplications here: that would add the record to
  // the cache twice and send a duplicate id in the replacement batch.
  await saveCollectionItem('careerApplications', record.id, record, { insertOnly: true });

  // Trigger automatic email notification (awaited so button loading state reflects delivery)
  await triggerSubmissionEmail('careerApplication', record).catch(() => {});

  return record;
};
