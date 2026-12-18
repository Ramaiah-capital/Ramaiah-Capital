/**
 * Designed HTML email templates for Ramaiah Capital.
 *
 * Uses inline CSS so the layout renders reliably in Gmail, Outlook, and mobile
 * mail clients.
 */

const escapeHtml = (value = '') =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const wrapEmailLayout = ({
  badge,
  heading,
  greeting,
  intro,
  reference,
  rows = [],
  closingNote,
  senderName,
  company = {},
}) => {
  const safeSender = escapeHtml(senderName || company.name || 'Ramaiah Capital');
  const safeBadge = escapeHtml(badge || 'Notification');
  const safeHeading = escapeHtml(heading || '');
  const safeGreeting = escapeHtml(greeting || 'Dear Customer,');
  const safeIntro = escapeHtml(intro || '');
  const safeClosing = escapeHtml(
    closingNote || 'Our team will review your submission and get in touch with you shortly.'
  );

  const referenceBlock = reference
    ? `
      <tr>
        <td style="padding:0 32px 20px 32px;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#fff5f6;border:1px solid #f7c7cc;border-radius:10px;">
            <tr>
              <td style="padding:14px 18px;text-align:center;">
                <div style="font-size:11px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:#9b1c26;">Reference Number</div>
                <div style="margin-top:4px;font-size:20px;font-weight:700;color:#171717;letter-spacing:0.5px;">${escapeHtml(reference)}</div>
              </td>
            </tr>
          </table>
        </td>
      </tr>`
    : '';

  const validRows = rows.filter((r) => r && r.value !== undefined && r.value !== null && String(r.value).trim() !== '');
  const detailsBlock = validRows.length
    ? `
      <tr>
        <td style="padding:0 32px 24px 32px;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #e5e5e5;border-radius:10px;overflow:hidden;border-collapse:separate;">
            <tr>
              <td colspan="2" style="background:#f7f7f7;padding:10px 16px;font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:#666666;border-bottom:1px solid #e5e5e5;">
                Submission Summary
              </td>
            </tr>
            ${validRows
              .map(
                (r, idx) => `
              <tr>
                <td style="padding:10px 16px;font-size:13px;color:#666666;width:38%;${idx < validRows.length - 1 ? 'border-bottom:1px solid #f0f0f0;' : ''}">${escapeHtml(r.label)}</td>
                <td style="padding:10px 16px;font-size:13px;font-weight:600;color:#171717;${idx < validRows.length - 1 ? 'border-bottom:1px solid #f0f0f0;' : ''}">${escapeHtml(r.value)}</td>
              </tr>`
              )
              .join('')}
          </table>
        </td>
      </tr>`
    : '';

  const footerContact = [company.email, company.phone].filter(Boolean).map(escapeHtml).join(' &nbsp;|&nbsp; ');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeHeading}</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#171717;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background-color:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e5e5e5;box-shadow:0 4px 16px rgba(0,0,0,0.05);">
          <!-- Top Accent Bar -->
          <tr>
            <td style="height:5px;background-color:#e63847;font-size:0;line-height:0;">&nbsp;</td>
          </tr>
          <!-- Header -->
          <tr>
            <td style="background-color:#171717;padding:24px 32px;">
              <div style="font-size:11px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:#e63847;">${safeBadge}</div>
              <div style="margin-top:6px;font-size:22px;font-weight:700;color:#ffffff;">${safeSender}</div>
            </td>
          </tr>
          <!-- Main Body -->
          <tr>
            <td style="padding:28px 32px 16px 32px;">
              <h1 style="margin:0 0 14px 0;font-size:20px;font-weight:700;color:#171717;">${safeHeading}</h1>
              <p style="margin:0 0 12px 0;font-size:15px;line-height:1.6;color:#333333;">${safeGreeting}</p>
              <p style="margin:0;font-size:15px;line-height:1.6;color:#555555;">${safeIntro}</p>
            </td>
          </tr>
          ${referenceBlock}
          ${detailsBlock}
          <!-- Closing -->
          <tr>
            <td style="padding:0 32px 28px 32px;">
              <p style="margin:0 0 18px 0;font-size:14px;line-height:1.6;color:#555555;">${safeClosing}</p>
              <p style="margin:0;font-size:14px;line-height:1.6;color:#171717;">
                Warm regards,<br />
                <strong>${safeSender}</strong>
              </p>
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="background-color:#f9fafb;border-top:1px solid #e5e5e5;padding:18px 32px;text-align:center;">
              <div style="font-size:12px;color:#666666;line-height:1.5;">
                ${footerContact || safeSender}
              </div>
              <div style="margin-top:6px;font-size:11px;color:#999999;">
                This is an automated confirmation email from ${safeSender}.
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
};

export function buildApplicantEmail({ triggerType, vars, submission = {}, company = {} }) {
  const senderName = vars.senderName || company.name || 'Ramaiah Capital';
  const name = vars.name || 'Customer';

  const configs = {
    loanApplication: {
      subject: `Loan Application Received (${vars.reference || 'Confirmed'}) - ${senderName}`,
      badge: 'Loan Application',
      heading: 'We Have Received Your Loan Application',
      intro: `Thank you for applying for ${vars.product || 'a loan'} with ${senderName}. Your application has been logged successfully.`,
      closingNote: 'Our loan team will review your details and contact you via your preferred contact method.',
      rows: [
        { label: 'Applicant Name', value: name },
        { label: 'Loan Product', value: vars.product },
        { label: 'Loan Amount', value: submission.loanAmount ? `₹${Number(submission.loanAmount).toLocaleString('en-IN')}` : '' },
        { label: 'Preferred Contact', value: submission.contactMethod },
        { label: 'Submitted On', value: vars.date },
      ],
    },
    careerApplication: {
      subject: `Career Application Received - ${vars.jobTitle || 'Open Position'} | ${senderName}`,
      badge: 'Careers',
      heading: 'Thank You for Applying!',
      intro: `We have received your application for the ${vars.jobTitle || 'selected'} position at ${senderName}.`,
      closingNote: 'Our HR team will review your profile and resume, and reach out if your profile is shortlisted.',
      rows: [
        { label: 'Candidate Name', value: name },
        { label: 'Position', value: vars.jobTitle },
        { label: 'Location', value: submission.location },
        { label: 'Experience', value: submission.experience ? `${submission.experience} years` : '' },
        { label: 'Submitted On', value: vars.date },
      ],
    },
    contact: {
      subject: `Thank You for Contacting ${senderName}`,
      badge: 'Contact Enquiry',
      heading: 'We Received Your Message',
      intro: `Thank you for reaching out to ${senderName}. Your enquiry has been recorded and assigned to our support team.`,
      closingNote: 'A member of our team will respond to you shortly using the contact details you provided.',
      rows: [
        { label: 'Name', value: name },
        { label: 'Email', value: vars.email },
        { label: 'Subject', value: submission.subject },
        { label: 'Submitted On', value: vars.date },
      ],
    },
    complaint: {
      subject: `Complaint Registered (${vars.reference || 'Confirmed'}) - ${senderName}`,
      badge: 'Grievance Redressal',
      heading: 'Your Complaint Has Been Registered',
      intro: `We acknowledge receipt of your concern submitted to ${senderName}. Please retain your reference number for future tracking.`,
      closingNote: 'Our Grievance Redressal team is reviewing your complaint and will contact you at the earliest.',
      rows: [
        { label: 'Customer Name', value: name },
        { label: 'Category', value: submission.category },
        { label: 'Product', value: submission.product },
        { label: 'Preferred Contact', value: submission.contactMethod },
        { label: 'Submitted On', value: vars.date },
      ],
    },
    partnerEnquiry: {
      subject: `Partnership Enquiry Received - ${senderName}`,
      badge: 'Partnership Enquiry',
      heading: 'Thank You for Your Partnership Interest',
      intro: `We have received your partnership enquiry${vars.organization ? ` on behalf of ${vars.organization}` : ''}.`,
      closingNote: 'Our partnerships team will review your details and connect with you shortly.',
      rows: [
        { label: 'Organization', value: vars.organization },
        { label: 'Contact Person', value: name },
        { label: 'Partnership Type', value: submission.partnershipType },
        { label: 'Submitted On', value: vars.date },
      ],
    },
  };

  const c = configs[triggerType] || configs.contact;
  const text = `Dear ${name},\n\n${c.intro}${vars.reference ? `\nReference Number: ${vars.reference}` : ''}\n\n${c.closingNote}\n\nRegards,\n${senderName}`;
  const html = wrapEmailLayout({
    badge: c.badge,
    heading: c.heading,
    greeting: `Dear ${name},`,
    intro: c.intro,
    reference: vars.reference,
    rows: c.rows,
    closingNote: c.closingNote,
    senderName,
    company,
  });

  return { subject: c.subject, text, html };
}

export function buildAdminEmail({ triggerLabel, vars, submission = {}, company = {} }) {
  const senderName = vars.senderName || company.name || 'Ramaiah Capital';
  const subject = `[${triggerLabel}] New submission from ${vars.name || 'Customer'}`;
  const detailsRows = Object.entries(submission || {})
    .filter(([key, val]) => val !== undefined && val !== null && val !== '' && key !== 'attachmentId')
    .map(([key, val]) => ({
      label: key,
      value: typeof val === 'object' ? JSON.stringify(val) : String(val),
    }));

  const text = `New ${triggerLabel} received on ${vars.date}.\n\nApplicant Email: ${vars.email || 'N/A'}\nName: ${vars.name || 'N/A'}\nReference: ${vars.reference || 'N/A'}\n\n--- Submission Details ---\n${detailsRows.map((r) => `${r.label}: ${r.value}`).join('\n')}`;

  const html = wrapEmailLayout({
    badge: 'Admin Alert',
    heading: `New ${triggerLabel}`,
    greeting: 'Hello Admin,',
    intro: `A new ${triggerLabel.toLowerCase()} was submitted on ${vars.date}.`,
    reference: vars.reference,
    rows: detailsRows,
    closingNote: 'Log in to the Admin Dashboard to review and follow up on this submission.',
    senderName,
    company,
  });

  return { subject, text, html };
}

export function buildTestEmailTemplate({ from, senderName, date, company = {} }) {
  const safeSender = senderName || company.name || 'Ramaiah Capital';
  const subject = `Test Email - ${safeSender} Notification Connection`;
  const text = `This is a test email from ${safeSender} Admin Panel.\n\nConnected Sender: ${from}\nSent at: ${date}`;
  const html = wrapEmailLayout({
    badge: 'Connection Test',
    heading: 'Email Connection Verified',
    greeting: 'Hello Admin,',
    intro: `Your email notification connection for ${safeSender} is working properly.`,
    rows: [
      { label: 'Connected Sender', value: from },
      { label: 'Provider', value: 'Google Email API' },
      { label: 'Sent At', value: date },
    ],
    closingNote: 'Automatic emails will now be sent using this connection whenever a customer submits a form.',
    senderName: safeSender,
    company,
  });
  return { subject, text, html };
}
