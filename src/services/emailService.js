/**
 * Automatic Email Notification Service.
 *
 * Designed with a single replaceable adapter (`sendViaGoogleEmailApi`) so you
 * can plug in your Google Email API (Gmail API / OAuth2 / Edge Function) later
 * without changing any form or admin UI code.
 */

import {
  getEmailNotificationSettings,
  DEFAULT_EMAIL_NOTIFICATION_SETTINGS,
  appendEmailNotificationLog,
  getCompanyInfo,
} from './contentService';
import { whenSupabaseReady } from './supabaseSync';
import { supabase, isSupabaseConfigured, SUPABASE_URL, SUPABASE_ANON_KEY } from './supabase';
import { setCached } from './dataCache';
import { getAdminUsers } from './userManagementService';
import { PERMISSIONS } from './permissions';
import {
  buildApplicantEmail,
  buildAdminEmail,
  buildTestEmailTemplate,
} from './emailTemplates';

const TRIGGER_PERMISSION_MAP = {
  loanApplication: PERMISSIONS.LOAN_APPLICATIONS,
  careerApplication: PERMISSIONS.CAREERS,
  contact: PERMISSIONS.CONTACTS,
  complaint: PERMISSIONS.COMPLAINTS,
  partnerEnquiry: PERMISSIONS.CONTACTS,
};

const formatDate = (value) =>
  new Date(value || Date.now()).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

const interpolate = (template = '', vars = {}) =>
  String(template).replace(/\{\{(\w+)\}\}/g, (_, key) =>
    vars[key] !== undefined && vars[key] !== null ? String(vars[key]) : ''
  );

const sanitizeHeaderValue = (value = '') =>
  String(value).replace(/[\r\n\0]+/g, ' ').trim();

const encodeBase64Url = (str) => {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

const encodeMimeSubject = (subject = '') => {
  const bytes = new TextEncoder().encode(subject);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return `=?UTF-8?B?${btoa(binary)}?=`;
};

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * GOOGLE EMAIL API ADAPTER (REPLACE THIS FUNCTION LATER IF NEEDED)
 * ─────────────────────────────────────────────────────────────────────────────
 * Supports:
 * 1. Custom API / Edge Function endpoint (`settings.apiEndpoint`)
 * 2. Direct Gmail API (`https://gmail.googleapis.com/gmail/v1/users/me/messages/send`)
 *    when `settings.googleAccessToken` is provided
 * 3. Placeholder mode (records email in admin logs without failing submissions)
 */
export async function sendViaGoogleEmailApi(payload, settings) {
  const from = sanitizeHeaderValue(payload.from);
  const fromName = sanitizeHeaderValue(payload.fromName).replace(/"/g, "'");
  const to = sanitizeHeaderValue(payload.to);
  const replyTo = sanitizeHeaderValue(payload.replyTo);
  const subject = sanitizeHeaderValue(payload.subject);
  const { body, html } = payload;

  // Option A: Custom backend / Supabase Edge Function / Google Apps Script webhook
  if (settings.apiEndpoint && settings.apiEndpoint.trim()) {
    const endpoint = settings.apiEndpoint.trim();
    const headers = { 'Content-Type': 'application/json' };
    if (SUPABASE_URL && SUPABASE_ANON_KEY && endpoint.startsWith(SUPABASE_URL)) {
      headers.apikey = SUPABASE_ANON_KEY;
      headers.Authorization = `Bearer ${SUPABASE_ANON_KEY}`;
    }

    const response = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        provider: 'google_email_api',
        from,
        fromName,
        to,
        replyTo: replyTo || from,
        subject,
        text: body,
        html: html || undefined,
        googleClientId: settings.googleClientId || undefined,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      throw new Error(`Email API responded with ${response.status}: ${errorText || response.statusText}`);
    }

    return { status: 'sent', detail: 'Delivered via configured Email API endpoint.' };
  }

  // Option B: Direct Google Gmail API with OAuth2 Access Token
  if (settings.googleAccessToken && settings.googleAccessToken.trim()) {
    const content = html || body || '';
    const normalizedContent = String(content).replace(/\r?\n/g, '\r\n');
    const contentType = html
      ? 'Content-Type: text/html; charset=utf-8'
      : 'Content-Type: text/plain; charset=utf-8';
    const lines = [
      `From: ${fromName ? `"${fromName}" <${from}>` : from}`,
      `To: ${to}`,
      replyTo ? `Reply-To: ${replyTo}` : null,
      `Subject: ${encodeMimeSubject(subject)}`,
      'MIME-Version: 1.0',
      contentType,
      '',
      normalizedContent,
    ].filter((line) => line !== null);

    const raw = encodeBase64Url(lines.join('\r\n'));
    const response = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${settings.googleAccessToken.trim()}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ raw }),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      if (response.status === 401) {
        throw new Error('Google access token expired (401). Click "Connect with Google" in Admin → Email Notifications to reconnect, or use the Supabase Edge Function.');
      }
      if (response.status === 403) {
        throw new Error(`Gmail API permission error (403): Ensure Gmail API is enabled in Google Cloud Console and gmail.send scope was granted. ${errorText}`);
      }
      throw new Error(`Gmail API error ${response.status}: ${errorText || response.statusText}`);
    }

    return { status: 'sent', detail: 'Delivered via Google Gmail API.' };
  }

  // Option C: Placeholder mode until Google Email API is connected
  return {
    status: 'placeholder',
    detail: 'Queued in log (Google Email API not connected yet).',
  };
}

function buildAdminNotificationBody(triggerLabel, vars, submission) {
  const details = Object.entries(submission || {})
    .filter(([key, val]) => val !== undefined && val !== null && val !== '' && key !== 'attachmentId')
    .map(([key, val]) => `${key}: ${typeof val === 'object' ? JSON.stringify(val) : val}`)
    .join('\n');

  return `New ${triggerLabel} received on ${vars.date}.\n\nApplicant Email: ${vars.email || 'N/A'}\nName: ${vars.name || 'N/A'}\nReference: ${vars.reference || 'N/A'}\n\n--- Submission Details ---\n${details}`;
}

async function dispatchAndLog(payload, settings, meta) {
  const logBase = {
    id: (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : `mail_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    triggerType: meta.triggerType,
    audience: meta.audience,
    from: payload.from,
    to: payload.to,
    subject: payload.subject,
  };

  try {
    const result = await sendViaGoogleEmailApi(payload, settings);
    const entry = {
      ...logBase,
      status: result.status,
      detail: result.detail,
    };
    appendEmailNotificationLog(entry);
    if (isSupabaseConfigured && supabase) {
      supabase.rpc('append_email_log', { entry }).catch(() => {});
    }
    return { ok: true, ...result };
  } catch (error) {
    const entry = {
      ...logBase,
      status: 'failed',
      detail: error?.message || 'Unknown email delivery error',
    };
    appendEmailNotificationLog(entry);
    if (isSupabaseConfigured && supabase) {
      supabase.rpc('append_email_log', { entry }).catch(() => {});
    }
    return { ok: false, status: 'failed', detail: error?.message || 'Failed' };
  }
}

async function getFreshEmailSettings() {
  await whenSupabaseReady().catch(() => {});
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('site_content')
        .select('data')
        .eq('key', 'emailNotifications')
        .maybeSingle();
      let remoteSettings = !error && data?.data && typeof data.data === 'object' ? data.data : null;

      if (!remoteSettings) {
        const { data: rpcData, error: rpcError } = await supabase.rpc('get_public_email_settings');
        if (!rpcError && rpcData && typeof rpcData === 'object') {
          remoteSettings = rpcData;
        }
      }

      if (remoteSettings) {
        const merged = {
          ...DEFAULT_EMAIL_NOTIFICATION_SETTINGS,
          ...remoteSettings,
          googleClientId: remoteSettings.googleClientId || DEFAULT_EMAIL_NOTIFICATION_SETTINGS.googleClientId,
          triggers: {
            ...DEFAULT_EMAIL_NOTIFICATION_SETTINGS.triggers,
            ...(remoteSettings.triggers || {}),
          },
        };
        setCached('emailNotifications', merged);
        return merged;
      }
    } catch {
      // Fall back to cached settings
    }
  }
  return getEmailNotificationSettings();
}

async function getFreshAdminUsers() {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase.from('admin_users').select('id,data');
      if (!error && Array.isArray(data)) {
        const list = data.map((row) => ({
          ...(row.data || {}),
          id: row.data?.id ?? row.id,
        }));
        setCached('adminUsers', list);
        return list;
      }
    } catch {
      // Fall back to cached staff list
    }
  }
  return getAdminUsers();
}

async function getInternalRecipients(triggerType, settings, connectedEmail, applicantEmail) {
  const requiredPermission = TRIGGER_PERMISSION_MAP[triggerType];
  const seen = new Set();
  const recipients = [];

  const addEmail = (raw) => {
    const email = String(raw || '').trim();
    if (!email) return;
    const lower = email.toLowerCase();
    if (seen.has(lower)) return;
    seen.add(lower);
    recipients.push(email);
  };

  if (requiredPermission) {
    const users = await getFreshAdminUsers();
    if (users.length > 0) {
      for (const user of users) {
        if (user?.isActive === false) continue;
        const perms = Array.isArray(user?.permissions) ? user.permissions : [];
        if (perms.includes(requiredPermission)) {
          addEmail(user.email);
        }
      }
    } else if (isSupabaseConfigured && supabase) {
      try {
        const { data: rpcEmails, error: rpcErr } = await supabase.rpc('get_notification_recipients', {
          permission_key: requiredPermission,
        });
        if (!rpcErr && Array.isArray(rpcEmails)) {
          rpcEmails.forEach(addEmail);
        }
      } catch {
        // Ignore RPC fallback error
      }
    }
  }

  if (settings.notifyConnectedEmail && connectedEmail) {
    addEmail(connectedEmail);
  }

  // If the applicant already receives the customer confirmation email, avoid
  // also sending them the internal alert when they happen to be on the list.
  if (settings.sendToApplicant && applicantEmail) {
    const applicantLower = applicantEmail.toLowerCase();
    return recipients.filter((email) => email.toLowerCase() !== applicantLower);
  }

  return recipients;
}

/**
 * Trigger automatic emails when a user submits/applies on any public form.
 * Sends at most 2 emails:
 *   1. Customer confirmation email (to the applicant/submitter)
 *   2. Single internal email (to all active permitted staff + connected admin)
 * Never throws so public form submissions always succeed.
 */
export async function triggerSubmissionEmail(triggerType, submission = {}) {
  try {
    const settings = await getFreshEmailSettings();
    if (!settings.enabled) {
      console.warn('[Email] Skipped: notifications disabled');
      return { skipped: true, reason: 'Notifications disabled' };
    }

    const triggerConfig = settings.triggers?.[triggerType];
    if (!triggerConfig?.enabled) {
      console.warn(`[Email] Skipped: trigger "${triggerType}" disabled`);
      return { skipped: true, reason: 'Trigger disabled' };
    }

    const company = getCompanyInfo();
    const connectedEmail = (settings.connectedEmail || company.email || '').trim();
    if (!connectedEmail) {
      console.warn('[Email] Skipped: no connectedEmail configured');
      return { skipped: true, reason: 'No connected email configured' };
    }

    const applicantEmail = String(submission.email || '').trim();
    const vars = {
      name: submission.fullName || submission.name || submission.contactPerson || 'Applicant',
      email: applicantEmail,
      reference: submission.referenceNumber || submission.reference || submission.id || '',
      product: submission.loanProduct || submission.product || '',
      jobTitle: submission.jobTitle || '',
      organization: submission.organization || '',
      date: formatDate(submission.submittedAt || submission.createdAt),
      senderName: settings.senderName || company.name || 'Ramaiah Capital',
      type: triggerConfig.label || triggerType,
    };

    const jobs = [];

    // 1. Send confirmation email to the applicant / submitter
    if (settings.sendToApplicant && applicantEmail) {
      const applicantEmailContent = buildApplicantEmail({
        triggerType,
        vars,
        submission,
        company,
      });
      jobs.push(() =>
        dispatchAndLog(
          {
            from: connectedEmail,
            fromName: vars.senderName,
            to: applicantEmail,
            replyTo: settings.replyToEmail || connectedEmail,
            subject: applicantEmailContent.subject,
            body: applicantEmailContent.text,
            html: applicantEmailContent.html,
          },
          settings,
          { triggerType, audience: 'applicant' }
        )
      );
    }

    // 2. Send a single batched internal notification email to all permitted active staff + connected admin email
    const internalRecipients = await getInternalRecipients(
      triggerType,
      settings,
      connectedEmail,
      applicantEmail
    );

    if (internalRecipients.length > 0) {
      const adminEmailContent = buildAdminEmail({
        triggerLabel: triggerConfig.label || triggerType,
        vars,
        submission,
        company,
      });
      jobs.push(() =>
        dispatchAndLog(
          {
            from: connectedEmail,
            fromName: vars.senderName,
            to: internalRecipients.join(', '),
            replyTo: applicantEmail || connectedEmail,
            subject: adminEmailContent.subject,
            body: adminEmailContent.text,
            html: adminEmailContent.html,
          },
          settings,
          { triggerType, audience: 'internal' }
        )
      );
    }

    const results = [];
    for (const run of jobs) {
      results.push(await run());
    }
    return { skipped: false, results };
  } catch (error) {
    return { skipped: true, reason: error?.message || 'Unexpected error' };
  }
}

/**
 * Send a test email from the Admin Email Notification page.
 */
export async function sendTestEmail(toEmail, overrideSettings = null) {
  const settings = overrideSettings || getEmailNotificationSettings();
  const company = getCompanyInfo();
  const from = (settings.connectedEmail || company.email || '').trim();
  const recipient = (toEmail || from).trim();

  if (!from) {
    throw new Error('Please choose or enter a Connected Email address first.');
  }
  if (!recipient) {
    throw new Error('Please enter a recipient email address for the test.');
  }

  const testContent = buildTestEmailTemplate({
    from,
    senderName: settings.senderName || company.name || 'Ramaiah Capital',
    date: formatDate(),
    company,
  });

  return dispatchAndLog(
    {
      from,
      fromName: settings.senderName || company.name || 'Ramaiah Capital',
      to: recipient,
      replyTo: settings.replyToEmail || from,
      subject: testContent.subject,
      body: testContent.text,
      html: testContent.html,
    },
    settings,
    { triggerType: 'test', audience: 'test' }
  );
}
