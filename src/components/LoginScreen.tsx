import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, KeyRound, Lock, Mail } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../supabase';

type AuthMode = 'signin' | 'forgot';

interface LoginScreenProps {
  recoveryMode: boolean;
  onRecoveryComplete: () => void;
}

const inputDarkClass =
  'w-full px-3.5 py-2.5 text-sm bg-[#090d16] border border-slate-700/80 rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500';

export const LoginScreen: React.FC<LoginScreenProps> = ({
  recoveryMode,
  onRecoveryComplete,
}) => {
  const [mode, setMode] = useState<AuthMode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);
    setBusy(true);
    try {
      const { error: signInErr } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (signInErr) throw signInErr;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid email or password.');
    } finally {
      setBusy(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);
    setBusy(true);
    try {
      const { error: resetErr } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        {
          redirectTo: window.location.origin,
        },
      );
      if (resetErr) throw resetErr;
      setInfoMessage(
        'If this email is registered, a password reset link has been sent to your inbox.',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send reset email.');
    } finally {
      setBusy(false);
    }
  };

  const handleCompleteRecovery = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);
    if (password.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const { error: updateErr } = await supabase.auth.updateUser({
        password,
      });
      if (updateErr) throw updateErr;
      onRecoveryComplete();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update password.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#090d16] text-slate-100 flex flex-col">
      <header className="border-b border-slate-800/80 bg-[#0f172a] px-6 lg:px-10 py-4 flex items-center justify-between gap-8">
        <span className="text-lg font-bold tracking-tight text-slate-50 whitespace-nowrap shrink-0 font-display">
          Deepak Ghelot Plastics Shop
        </span>
        <span className="text-xs font-medium text-amber-400 whitespace-nowrap shrink-0">
          Private Bilty &amp; Khata Portal
        </span>
      </header>

      <main className="flex-1 flex items-center justify-center p-6 lg:p-12">
        <div className="max-w-md w-full bg-[#111827] border border-slate-800 rounded-2xl p-8">
          <p className="text-xs font-semibold text-amber-400 tracking-wide mb-2">
            Authorized Access Only
          </p>
          <h1 className="text-2xl font-bold text-slate-50 tracking-tight mb-2 [text-wrap:balance]">
            {recoveryMode
              ? 'Set New Password'
              : mode === 'signin'
              ? 'Sign in to Shop Ledger'
              : 'Reset Password'}
          </h1>
          <p className="text-xs text-slate-400 leading-relaxed mb-6">
            {recoveryMode
              ? 'Enter your new password below to regain access to Deepak Ghelot Plastics Shop.'
              : mode === 'forgot'
              ? 'Enter your authorized email address to receive a password reset link.'
              : 'Sign in with the shopkeeper credentials assigned by the administrator.'}
          </p>

          {!isSupabaseConfigured && (
            <div className="mb-5 px-4 py-3 bg-rose-950/60 border border-rose-800/80 rounded-lg text-xs text-rose-300">
              Supabase environment configuration is missing. Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.
            </div>
          )}

          {infoMessage && (
            <div className="mb-5 flex items-start gap-2 px-4 py-3 bg-emerald-950/60 border border-emerald-800/80 rounded-lg text-xs text-emerald-300">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{infoMessage}</span>
            </div>
          )}

          {error && (
            <div className="mb-5 px-4 py-3 bg-rose-950/60 border border-rose-800/80 rounded-lg text-xs text-rose-300">
              {error}
            </div>
          )}

          {recoveryMode ? (
            <form onSubmit={handleCompleteRecovery} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  New Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className={inputDarkClass}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className={inputDarkClass}
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-slate-950 bg-amber-500 hover:bg-amber-400 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
              >
                <KeyRound className="w-4 h-4" />
                <span>{busy ? 'Updating...' : 'Save New Password'}</span>
              </button>
            </form>
          ) : mode === 'signin' ? (
            <form onSubmit={handleSignIn} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter authorized email"
                  className={inputDarkClass}
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-slate-300">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('forgot');
                      setError(null);
                      setInfoMessage(null);
                    }}
                    className="text-xs font-medium text-amber-400 hover:text-amber-300"
                  >
                    Forgot password?
                  </button>
                </div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className={inputDarkClass}
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-slate-950 bg-amber-500 hover:bg-amber-400 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
              >
                <Lock className="w-4 h-4" />
                <span>{busy ? 'Signing in...' : 'Sign In'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <p className="pt-2 text-[11px] text-slate-500 text-center">
                Public registration is disabled. Only invited users can sign in.
              </p>
            </form>
          ) : (
            <form onSubmit={handleForgotPassword} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Authorized Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  className={inputDarkClass}
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-slate-950 bg-amber-500 hover:bg-amber-400 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
              >
                <Mail className="w-4 h-4" />
                <span>{busy ? 'Sending Reset Link...' : 'Send Password Reset Link'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setError(null);
                  setInfoMessage(null);
                }}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium text-slate-400 hover:text-slate-100"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Sign In</span>
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
};
