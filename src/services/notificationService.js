/**
 * Candidate confirmation helpers for the admin panel.
 *
 * HR can review an application and send a prefilled email or WhatsApp message
 * to the candidate. A static Vite site has no mail server or WhatsApp Business
 * API attached, so these links open the admin's own email/WhatsApp apps.
 */

const normalizePhone = (phone = '') => {
  const digits = String(phone).replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return digits;
  return digits;
};

const formatDate = (value) => {
  if (!value) return new Date().toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
  return new Date(value).toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
};

export const buildApplicationMessage = (application = {}) => {
  const name = application.fullName || 'Candidate';
  const role = application.jobTitle || 'the role';
  const category = application.jobCategory ? ` (${application.jobCategory})` : '';
  const date = formatDate(application.submittedAt);

  return `Hi ${name},\n\nThank you for applying for ${role}${category} at Ramaiah Capital. We have received your application and resume on ${date}.\n\nOur HR team will review your profile and get in touch with you shortly.\n\nRegards,\nRamaiah Capital`;
};

export const buildNotificationLinks = (application = {}, customMessage) => {
  const subject = `Application received - ${application.jobTitle || 'Your career application'}`;
  const body = customMessage || buildApplicationMessage(application);
  const email = application.email || '';
  const number = normalizePhone(application.phone);

  return {
    // Gmail web compose avoids opening the system's default mail app (Outlook).
    email: email
      ? `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(email)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
      : '',
    whatsapp: number
      ? `https://wa.me/${number}?text=${encodeURIComponent(body)}`
      : '',
  };
};


