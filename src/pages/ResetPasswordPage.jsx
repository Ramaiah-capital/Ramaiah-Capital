import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Lock,
  Mail,
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  ArrowLeft,
} from 'lucide-react';
import { adminAuthClient, isSupabaseConfigured } from '../services/supabase';
import { sendAdminPasswordReset, updateOwnAdminPassword } from '../services/userManagementService';
import useSeo from '../hooks/useSeo';

function extractRecoveryParams() {
  if (typeof window === 'undefined') return {};
  const search = new URLSearchParams(window.location.search || '');
  const rawHash = window.location.hash || '';
  const queryInHash = rawHash.includes('?') ? rawHash.split('?').slice(1).join('?') : '';
  const hashFragments = rawHash.split('#').filter(Boolean);
  const tokenHash = hashFragments.find((part) => part.includes('access_token=')) || '';
  const hashParams = new URLSearchParams(tokenHash || queryInHash);

  return {
    code: search.get('code') || hashParams.get('code') || '',
    tokenHash: search.get('token_hash') || hashParams.get('token_hash') || '',
    accessToken: hashParams.get('access_token') || search.get('access_token') || '',
    refreshToken: hashParams.get('refresh_token') || search.get('refresh_token') || '',
    type: hashParams.get('type') || search.get('type') || '',
    errorDesc:
      hashParams.get('error_description') ||
      search.get('error_description') ||
      hashParams.get('error') ||
      search.get('error') ||
      '',
  };
}

export default function ResetPasswordPage() {
  useSeo('Reset Password | Ramaiah Capital', 'Reset your Ramaiah Capital account password.', { noIndex: true });
  const navigate = useNavigate();
  const [stage, setStage] = useState('checking'); // checking | recovery | request | done
  const [email, setEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    let subscription = null;

    const initRecovery = async () => {
      if (!isSupabaseConfigured || !adminAuthClient) {
        if (active) setStage('request');
        return;
      }

      const { data } = adminAuthClient.auth.onAuthStateChange((event) => {
        if (!active) return;
        if (event === 'PASSWORD_RECOVERY') {
          setError('');
          setStage('recovery');
        }
      });
      subscription = data?.subscription;

      const { code, tokenHash, accessToken, refreshToken, type, errorDesc } = extractRecoveryParams();
      if (errorDesc) {
        if (active) {
          setError(decodeURIComponent(errorDesc.replace(/\+/g, ' ')));
          setStage('request');
        }
        return;
      }

      try {
        if (tokenHash) {
          const { error: otpErr } = await adminAuthClient.auth.verifyOtp({
            token_hash: tokenHash,
            type: type || 'recovery',
          });
          if (!otpErr && active) {
            setStage('recovery');
            return;
          }
          if (otpErr && active) {
            setError(otpErr.message || 'Recovery link expired or invalid. Request a new link below.');
            setStage('request');
            return;
          }
        }

        if (code) {
          const { error: exErr } = await adminAuthClient.auth.exchangeCodeForSession(code);
          if (!exErr && active) {
            setStage('recovery');
            return;
          }
          if (exErr && active) {
            setError(exErr.message || 'Recovery link expired or invalid. Request a new link below.');
            setStage('request');
            return;
          }
        }

        if (accessToken && refreshToken) {
          const { error: sessErr } = await adminAuthClient.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          });
          if (!sessErr && active) {
            setStage('recovery');
            return;
          }
          if (sessErr && active) {
            setError(sessErr.message || 'Recovery link expired or invalid. Request a new link below.');
            setStage('request');
            return;
          }
        }

        const { data: sessionData } = await adminAuthClient.auth.getSession();
        if (sessionData?.session && (type === 'recovery' || window.location.hash.includes('reset-password'))) {
          if (active) setStage('recovery');
          return;
        }
      } catch (err) {
        if (active) {
          setError(err?.message || 'Could not verify reset link.');
        }
      }

      if (active) setStage('request');
    };

    initRecovery();
    return () => {
      active = false;
      subscription?.unsubscribe();
    };
  }, []);

  const handleRequestLink = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    if (!email.trim()) {
      setError('Please enter your email address.');
      return;
    }
    setBusy(true);
    try {
      const res = await sendAdminPasswordReset(email);
      if (res.success) {
        setSuccessMsg(`Password reset link sent to ${email.trim()}. Check your inbox.`);
      } else {
        setError(res.error);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    if (!newPassword || newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const res = await updateOwnAdminPassword(newPassword);
      if (res.success) {
        setSuccessMsg('Your password has been updated successfully.');
        setNewPassword('');
        setConfirmPassword('');
        setStage('done');
        if (typeof window !== 'undefined' && window.location.search) {
          window.history.replaceState({}, document.title, `/reset-password`);
        }
      } else {
        setError(res.error);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#fff5f6] via-white to-[#fff5f6] flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-[#e63847] rounded-full mb-4">
            <KeyRound className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900">Reset Password</h1>
          <p className="text-gray-600 mt-2">Ramaiah Capital Staff Portal</p>
        </div>

        <div className="bg-white rounded-2xl shadow-xl p-8">
          {error && (
            <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          {successMsg && (
            <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-green-700">{successMsg}</p>
            </div>
          )}

          {stage === 'checking' && (
            <div className="py-8 flex flex-col items-center justify-center gap-3 text-gray-600">
              <Loader2 className="w-7 h-7 animate-spin text-[#e63847]" />
              <p className="text-sm">Verifying reset link…</p>
            </div>
          )}

          {stage === 'recovery' && (
            <form onSubmit={handleUpdatePassword} className="space-y-5">
              <h2 className="text-xl font-semibold text-gray-900">Set New Password</h2>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">New Password</label>
                <div className="relative">
                  <Lock className="w-5 h-5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full pl-11 pr-12 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#e63847] focus:border-transparent"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Confirm Password</label>
                <div className="relative">
                  <Lock className="w-5 h-5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    className="w-full pl-11 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#e63847] focus:border-transparent"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full inline-flex items-center justify-center gap-2 py-3 bg-[#e63847] text-white rounded-lg font-medium hover:bg-[#c4303c] transition-colors disabled:opacity-50"
              >
                {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                {busy ? 'Updating Password...' : 'Update Password'}
              </button>
            </form>
          )}

          {stage === 'request' && (
            <form onSubmit={handleRequestLink} className="space-y-5">
              <h2 className="text-xl font-semibold text-gray-900">Send Password Reset Link</h2>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Staff Email Address</label>
                <div className="relative">
                  <Mail className="w-5 h-5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@ramaiahcapital.com"
                    className="w-full pl-11 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#e63847] focus:border-transparent"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full inline-flex items-center justify-center gap-2 py-3 bg-[#e63847] text-white rounded-lg font-medium hover:bg-[#c4303c] transition-colors disabled:opacity-50"
              >
                {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                {busy ? 'Sending Reset Link...' : 'Send Reset Link'}
              </button>
            </form>
          )}

          {stage === 'done' && (
            <div className="space-y-4">
              <button
                type="button"
                onClick={() => navigate('/admin/login')}
                className="w-full py-3 bg-[#e63847] text-white rounded-lg font-medium hover:bg-[#c4303c] transition-colors"
              >
                Continue to Sign In
              </button>
            </div>
          )}

          <div className="mt-6 pt-5 border-t border-gray-200 text-center">
            <Link
              to="/admin/login"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#e63847] hover:underline"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
