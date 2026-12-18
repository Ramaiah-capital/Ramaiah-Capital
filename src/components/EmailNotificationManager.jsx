import { useEffect, useMemo, useState } from 'react';
import {
  Mail, Send, CheckCircle2, AlertCircle, Clock, Trash2,
  KeyRound, Settings2, Eye, EyeOff, Save, Loader2,
} from 'lucide-react';
import {
  getEmailNotificationSettings,
  saveEmailNotificationSettings,
  getEmailNotificationLogs,
  clearEmailNotificationLogs,
  getCompanyInfo,
} from '../services/contentService';
import { getAdminUsers } from '../services/userManagementService';
import { sendTestEmail } from '../services/emailService';
import { takeSupabaseResults } from '../services/supabaseSync';
import { supabase, adminAuthClient, isSupabaseConfigured, SUPABASE_URL } from '../services/supabase';
import { setCached } from '../services/dataCache';
import { useAdminConfirm } from './AdminConfirmModal';

const inputClass =
  'w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[#e63847] focus:border-transparent';

const STATUS_BADGE = {
  sent: 'bg-green-100 text-green-700',
  placeholder: 'bg-amber-100 text-amber-800',
  failed: 'bg-red-100 text-red-700',
};

const STATUS_LABEL = {
  sent: 'Sent',
  placeholder: 'Queued (API Placeholder)',
  failed: 'Failed',
};

const formatDate = (value) => {
  if (!value) return '—';
  return new Date(value).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const loadGoogleIdentityScript = () =>
  new Promise((resolve, reject) => {
    if (window.google?.accounts?.oauth2) {
      resolve(window.google);
      return;
    }
    const existing = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(window.google));
      existing.addEventListener('error', () => reject(new Error('Failed to load Google Identity Services.')));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(window.google);
    script.onerror = () => reject(new Error('Failed to load Google Identity Services.'));
    document.head.appendChild(script);
  });

export default function EmailNotificationManager() {
  const [settings, setSettings] = useState(getEmailNotificationSettings);
  const [logs, setLogs] = useState(getEmailNotificationLogs);
  const [testRecipient, setTestRecipient] = useState('');
  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [connectingGoogle, setConnectingGoogle] = useState(false);
  const [showToken, setShowToken] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const { confirm, confirmModal } = useAdminConfirm();

  const syncFromSupabase = async () => {
    const client = adminAuthClient || supabase;
    if (!isSupabaseConfigured || !client) return;
    const { data, error } = await client
      .from('site_content')
      .select('key,data')
      .in('key', ['emailNotifications', 'emailNotificationLogs']);
    if (error || !Array.isArray(data)) return;
    for (const row of data) {
      if (row?.key) setCached(row.key, row.data);
    }
    setSettings(getEmailNotificationSettings());
    setLogs(getEmailNotificationLogs());
  };

  useEffect(() => {
    syncFromSupabase().catch(() => {});
    const refresh = () => {
      setSettings(getEmailNotificationSettings());
      setLogs(getEmailNotificationLogs());
    };
    window.addEventListener('contentUpdated', refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener('contentUpdated', refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  const suggestedEmails = useMemo(() => {
    const set = new Set();
    const companyEmail = getCompanyInfo()?.email;
    if (companyEmail) set.add(companyEmail.trim());
    for (const user of getAdminUsers() || []) {
      if (user?.email) set.add(user.email.trim());
    }
    return Array.from(set).filter(Boolean);
  }, []);

  const showFeedback = (text, type = 'success') => {
    setFeedback({ text, type });
    setTimeout(() => setFeedback(null), 4500);
  };

  const updateField = (key, value) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async (e) => {
    if (e) e.preventDefault();
    const confirmed = await confirm({
      title: 'Save Email Settings?',
      message: 'Save and apply these Email Notification settings across the website?',
      confirmLabel: 'Save Settings',
      tone: 'primary',
    });
    if (!confirmed) return;

    setSaving(true);
    try {
      const res = saveEmailNotificationSettings(settings);
      const dbResults = await takeSupabaseResults().catch(() => []);
      const dbFailed = dbResults.some((r) => r && r.ok === false);
      if ((res && res.ok === false) || dbFailed) {
        showFeedback('Could not save email settings to Supabase. Check your connection.', 'error');
        return;
      }
      showFeedback('Email notification settings saved.');
    } finally {
      setSaving(false);
    }
  };

  const handleSendTest = async () => {
    setTesting(true);
    try {
      // Persist current settings first so public forms use the exact same config
      saveEmailNotificationSettings(settings);
      await takeSupabaseResults().catch(() => []);

      const target = (testRecipient || settings.connectedEmail || '').trim();
      const result = await sendTestEmail(target, settings);
      setLogs(getEmailNotificationLogs());
      if (result.status === 'sent') {
        showFeedback(`Test email sent to ${target}.`);
      } else if (result.status === 'placeholder') {
        showFeedback(`Test email logged for ${target} (Google Email API placeholder mode).`);
      } else {
        showFeedback(result.detail || 'Test email failed.', 'error');
      }
    } catch (err) {
      showFeedback(err?.message || 'Failed to send test email.', 'error');
    } finally {
      setTesting(false);
    }
  };

  const handleClearLogs = async () => {
    const confirmed = await confirm({
      title: 'Clear Notification Log?',
      message: 'Are you sure you want to clear all email activity logs?',
      confirmLabel: 'Clear Log',
      tone: 'danger',
    });
    if (!confirmed) return;

    clearEmailNotificationLogs();
    setLogs([]);
    showFeedback('Notification log cleared.');
  };

  const handleConnectGoogle = async () => {
    const clientId = (settings.googleClientId || '').trim();
    if (!clientId) {
      showFeedback('Please enter your Google OAuth Client ID first.', 'error');
      return;
    }
    setConnectingGoogle(true);
    try {
      const google = await loadGoogleIdentityScript();
      const tokenClient = google.accounts.oauth2.initTokenClient({
        client_id: clientId,
        scope: 'https://www.googleapis.com/auth/gmail.send https://www.googleapis.com/auth/userinfo.email',
        callback: async (tokenResponse) => {
          try {
            if (tokenResponse?.error) {
              showFeedback(`Google OAuth error: ${tokenResponse.error}`, 'error');
              setConnectingGoogle(false);
              return;
            }
            const accessToken = tokenResponse?.access_token || '';
            let email = settings.connectedEmail;
            if (accessToken) {
              const userRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
                headers: { Authorization: `Bearer ${accessToken}` },
              }).catch(() => null);
              if (userRes?.ok) {
                const userInfo = await userRes.json();
                if (userInfo?.email) email = userInfo.email;
              }
            }
            const next = {
              ...settings,
              connectedEmail: email,
              googleAccessToken: accessToken,
            };
            setSettings(next);
            saveEmailNotificationSettings(next);
            const dbResults = await takeSupabaseResults().catch(() => []);
            if (dbResults.some((r) => r && r.ok === false)) {
              showFeedback(`Connected Google (${email}), but failed to save to Supabase.`, 'error');
            } else {
              showFeedback(`Connected Google account${email ? ` (${email})` : ''}.`);
            }
          } catch (err) {
            showFeedback(err?.message || 'Failed to complete Google connection.', 'error');
          } finally {
            setConnectingGoogle(false);
          }
        },
      });
      tokenClient.requestAccessToken({ prompt: 'consent' });
    } catch (err) {
      showFeedback(err?.message || 'Could not start Google Sign-In.', 'error');
      setConnectingGoogle(false);
    }
  };

  const isApiConnected = Boolean(
    (settings.apiEndpoint && settings.apiEndpoint.trim()) ||
    (settings.googleAccessToken && settings.googleAccessToken.trim())
  );

  return (
    <div className="space-y-6">
      {confirmModal}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 pb-4">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Email Notifications</h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Choose the connected email address and configure automatic emails when users apply or submit forms.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <label className="inline-flex items-center gap-2 text-sm font-medium text-gray-700 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(settings.enabled)}
              onChange={(e) => updateField('enabled', e.target.checked)}
              className="h-4 w-4 rounded border-gray-300 text-[#e63847] focus:ring-[#e63847]"
            />
            Auto-Send Enabled
          </label>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#e63847] hover:bg-[#c4303c] text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`flex items-center gap-2 px-4 py-3 rounded-lg text-sm border ${
            feedback.type === 'error'
              ? 'bg-red-50 text-red-700 border-red-200'
              : 'bg-green-50 text-green-700 border-green-200'
          }`}
        >
          {feedback.type === 'error' ? (
            <AlertCircle className="w-4 h-4 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {isApiConnected ? (
        <div className="flex items-start gap-2.5 px-4 py-3 rounded-lg text-xs bg-green-50 text-green-900 border border-green-200">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-green-600" />
          <div>
            <p className="font-semibold">
              Connected{settings.connectedEmail ? `: ${settings.connectedEmail}` : ''}
            </p>
            <p className="mt-0.5 text-green-800">
              Email delivery is connected and ready. Automatic notifications will be sent when users submit forms.
            </p>
          </div>
        </div>
      ) : (
        <div className="flex items-start gap-2.5 px-4 py-3 rounded-lg text-xs bg-amber-50 text-amber-900 border border-amber-200">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
          <div>
            <p className="font-semibold">Real email delivery is not connected yet (Placeholder Mode)</p>
            <p className="mt-0.5 text-amber-800">
              Click <strong>Connect with Google</strong> below (and ensure the Gmail API is enabled in your Google Cloud project)
              or enter your deployed Supabase Edge Function URL in <strong>Email API Endpoint</strong> so customer submissions actually send emails.
            </p>
          </div>
        </div>
      )}

      {logs[0]?.status === 'failed' && (
        <div className="flex items-start gap-2.5 px-4 py-3 rounded-lg text-xs bg-red-50 text-red-800 border border-red-200">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
          <div>
            <p className="font-semibold">Latest email delivery failed</p>
            <p className="mt-0.5">{logs[0].detail}</p>
          </div>
        </div>
      )}

      {/* Connection Setup */}
      <div className="rounded-xl border border-gray-200 bg-gray-50/60 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Mail className="w-4 h-4 text-[#e63847]" />
            <h3 className="font-semibold text-gray-900 text-sm">Connected Mail &amp; Google Email API</h3>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              disabled={connectingGoogle}
              onClick={handleConnectGoogle}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-gray-100 border border-gray-300 text-gray-800 text-xs font-medium rounded-lg transition-colors disabled:opacity-60"
            >
              <KeyRound className="w-3.5 h-3.5 text-[#e63847]" />
              {connectingGoogle ? 'Connecting...' : isApiConnected ? 'Reconnect Google' : 'Connect with Google'}
            </button>
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${
                isApiConnected ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-800'
              }`}
            >
              {isApiConnected ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Connected
                </>
              ) : (
                'Not Connected (Placeholder Mode)'
              )}
            </span>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Choose / Enter Connected Email *
            </label>
            <input
              type="email"
              value={settings.connectedEmail}
              onChange={(e) => updateField('connectedEmail', e.target.value)}
              placeholder="e.g. notifications@ramaiahcapital.com"
              className={inputClass}
            />
            {suggestedEmails.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {suggestedEmails.map((email) => (
                  <button
                    key={email}
                    type="button"
                    onClick={() => updateField('connectedEmail', email)}
                    className={`px-2 py-0.5 rounded text-xs border transition-colors ${
                      settings.connectedEmail === email
                        ? 'bg-red-100 border-red-300 text-[#c4303c] font-medium'
                        : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    {email}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Sender Display Name
            </label>
            <input
              type="text"
              value={settings.senderName}
              onChange={(e) => updateField('senderName', e.target.value)}
              placeholder="Ramaiah Capital"
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Reply-To Email (Optional)
            </label>
            <input
              type="email"
              value={settings.replyToEmail}
              onChange={(e) => updateField('replyToEmail', e.target.value)}
              placeholder="Same as connected email if blank"
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Email API Endpoint (24/7 Edge Function)
            </label>
            <input
              type="url"
              value={settings.apiEndpoint}
              onChange={(e) => updateField('apiEndpoint', e.target.value)}
              placeholder="https://your-project.supabase.co/functions/v1/send-email"
              className={inputClass}
            />
            {SUPABASE_URL && settings.apiEndpoint !== `${SUPABASE_URL}/functions/v1/send-email` && (
              <button
                type="button"
                onClick={() => updateField('apiEndpoint', `${SUPABASE_URL}/functions/v1/send-email`)}
                className="mt-1.5 text-xs font-medium text-[#e63847] hover:underline"
              >
                Use 24/7 Supabase Edge Function URL
              </button>
            )}
          </div>
        </div>

        {/* Google Email API Credentials (Placeholder) */}
        <div className="pt-2 border-t border-gray-200 grid sm:grid-cols-2 gap-4">
          <div>
            <label className="flex items-center gap-1.5 text-xs font-medium text-gray-700 mb-1">
              <KeyRound className="w-3.5 h-3.5 text-gray-400" />
              Google OAuth Client ID (Optional)
            </label>
            <input
              type="text"
              value={settings.googleClientId}
              onChange={(e) => updateField('googleClientId', e.target.value)}
              placeholder="xxxxxxxxxxxx.apps.googleusercontent.com"
              className={inputClass}
            />
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-xs font-medium text-gray-700 mb-1">
              <KeyRound className="w-3.5 h-3.5 text-gray-400" />
              Google Gmail API Access Token (Optional)
            </label>
            <div className="relative">
              <input
                type={showToken ? 'text' : 'password'}
                value={settings.googleAccessToken}
                onChange={(e) => updateField('googleAccessToken', e.target.value)}
                placeholder="Paste OAuth2 token or replace adapter later"
                className={`${inputClass} pr-9`}
              />
              <button
                type="button"
                onClick={() => setShowToken((v) => !v)}
                className="absolute right-2.5 top-2.5 text-gray-400 hover:text-gray-600"
                title={showToken ? 'Hide token' : 'Show token'}
              >
                {showToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>

        <p className="text-xs text-gray-500">
          Developer note: The Google Email API integration lives in{' '}
          <code className="px-1 py-0.5 bg-gray-200/70 rounded text-gray-700">
            src/services/emailService.js
          </code>{' '}
          (<code className="px-1 py-0.5 bg-gray-200/70 rounded text-gray-700">sendViaGoogleEmailApi</code>).
          Until you connect your live Google Email API, submissions still work normally and record queued emails in the log below.
        </p>
      </div>

      {/* Recipient Rules */}
      <div className="rounded-xl border border-gray-200 p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Settings2 className="w-4 h-4 text-[#e63847]" />
          <h3 className="font-semibold text-gray-900 text-sm">Automatic Delivery Rules</h3>
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          <label className="flex items-start gap-3 p-3 rounded-lg border border-gray-200 hover:bg-gray-50 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(settings.sendToApplicant)}
              onChange={(e) => updateField('sendToApplicant', e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-gray-300 text-[#e63847] focus:ring-[#e63847]"
            />
            <div>
              <p className="text-sm font-medium text-gray-900">Email the Applicant / Submitter</p>
              <p className="text-xs text-gray-500">
                Automatically send a confirmation email to the email address entered in the form.
              </p>
            </div>
          </label>

          <label className="flex items-start gap-3 p-3 rounded-lg border border-gray-200 hover:bg-gray-50 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(settings.notifyConnectedEmail)}
              onChange={(e) => updateField('notifyConnectedEmail', e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-gray-300 text-[#e63847] focus:ring-[#e63847]"
            />
            <div>
              <p className="text-sm font-medium text-gray-900">Notify Connected Admin Email</p>
              <p className="text-xs text-gray-500">
                Also forward a submission alert to {settings.connectedEmail || 'the connected email'}.
              </p>
            </div>
          </label>
        </div>
      </div>

      {/* Test Email */}
      <div className="rounded-xl border border-gray-200 p-5 space-y-3">
        <h3 className="font-semibold text-gray-900 text-sm">Test Email Connection</h3>
        <div className="flex flex-wrap gap-3">
          <input
            type="email"
            value={testRecipient}
            onChange={(e) => setTestRecipient(e.target.value)}
            placeholder={settings.connectedEmail || 'Enter recipient email for test'}
            className="flex-1 min-w-[220px] px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[#e63847] focus:border-transparent"
          />
          <button
            type="button"
            disabled={testing}
            onClick={handleSendTest}
            className="inline-flex items-center gap-2 px-4 py-2 bg-gray-900 hover:bg-gray-800 disabled:opacity-60 text-white text-sm font-medium rounded-lg transition-colors"
          >
            <Send className="w-4 h-4" />
            {testing ? 'Sending...' : 'Send Test Email'}
          </button>
        </div>
      </div>

      {/* Activity Log */}
      <div className="rounded-xl border border-gray-200 p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-gray-500" />
            <h3 className="font-semibold text-gray-900 text-sm">
              Recent Email Activity ({logs.length})
            </h3>
          </div>
          {logs.length > 0 && (
            <button
              type="button"
              onClick={handleClearLogs}
              className="inline-flex items-center gap-1 text-xs text-red-600 hover:text-red-700"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear Log
            </button>
          )}
        </div>

        {logs.length === 0 ? (
          <p className="text-sm text-gray-500 py-4 text-center">
            No email notifications logged yet. Submit a form or send a test email to verify.
          </p>
        ) : (
          <div className="divide-y divide-gray-100 max-h-80 overflow-y-auto">
            {logs.map((log) => (
              <div key={log.id} className="py-2.5 flex flex-wrap items-start justify-between gap-2 text-xs">
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium text-gray-900">{log.subject}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                        STATUS_BADGE[log.status] || 'bg-gray-100 text-gray-700'
                      }`}
                    >
                      {STATUS_LABEL[log.status] || log.status}
                    </span>
                  </div>
                  <p className="text-gray-600">
                    To: <span className="font-medium">{log.to}</span> · From: {log.from} ·{' '}
                    <span className="capitalize">{log.audience}</span>
                  </p>
                  {log.detail && <p className="text-gray-400">{log.detail}</p>}
                </div>
                <span className="text-gray-400 shrink-0">{formatDate(log.timestamp)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
