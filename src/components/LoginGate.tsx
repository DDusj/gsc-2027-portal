import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Clock,
  Copy,
  KeyRound,
  Lock,
  LogOut,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { AuthSessionState } from '../types';
import {
  configureGoogleClientId,
  signInWithGoogleCredential,
  signOutPortal,
} from '../utils/authApi';

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (opts: {
            client_id: string;
            callback: (resp: { credential: string }) => void;
          }) => void;
          renderButton: (
            el: HTMLElement,
            opts: Record<string, string | number>
          ) => void;
        };
      };
    };
  }
}

interface LoginGateProps {
  auth: AuthSessionState;
  onAuthChange: (next: AuthSessionState) => void;
  onRefresh: () => Promise<void>;
}

export const LoginGate: React.FC<LoginGateProps> = ({
  auth,
  onAuthChange,
  onRefresh,
}) => {
  const btnRef = useRef<HTMLDivElement | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [clientIdInput, setClientIdInput] = useState('');
  const [setupCode, setSetupCode] = useState('');
  const [copiedOrigin, setCopiedOrigin] = useState(false);
  const [gsiReady, setGsiReady] = useState(false);

  const origin = window.location.origin;

  useEffect(() => {
    if (!auth.googleClientId || auth.authenticated) return;

    const loadAndRender = () => {
      if (!window.google?.accounts?.id || !btnRef.current) return;
      setGsiReady(true);
      window.google.accounts.id.initialize({
        client_id: auth.googleClientId,
        callback: async (response) => {
          setError(null);
          setBusy(true);
          try {
            const next = await signInWithGoogleCredential(response.credential);
            onAuthChange(next);
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Google Sign-In failed');
          } finally {
            setBusy(false);
          }
        },
      });
      btnRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(btnRef.current, {
        theme: 'outline',
        size: 'large',
        width: 300,
        text: 'signin_with',
        shape: 'pill',
      });
    };

    if (window.google?.accounts?.id) {
      loadAndRender();
      return;
    }

    const existing = document.getElementById('google-gsi-script');
    if (existing) {
      existing.addEventListener('load', loadAndRender);
      return () => existing.removeEventListener('load', loadAndRender);
    }

    const script = document.createElement('script');
    script.id = 'google-gsi-script';
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = loadAndRender;
    document.head.appendChild(script);
  }, [auth.googleClientId, auth.authenticated, onAuthChange]);

  const handleSaveClientId = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await configureGoogleClientId(clientIdInput.trim(), setupCode.trim());
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save Google Client ID');
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    setBusy(true);
    try {
      await signOutPortal();
      await onRefresh();
    } finally {
      setBusy(false);
    }
  };

  const copyOrigin = async () => {
    try {
      await navigator.clipboard.writeText(origin);
      setCopiedOrigin(true);
      setTimeout(() => setCopiedOrigin(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-gold-50/40 flex flex-col items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200/90 shadow-xl overflow-hidden">
        {/* Top Brand Header */}
        <div className="bg-white border-b border-slate-200/90 px-7 pt-6 pb-5 text-center space-y-3">
          <img
            src="/images/gsc-logo-card.jpg"
            alt="The Gregory Standard — Next Level Performance · Pathway to Mastery"
            className="h-28 mx-auto object-contain"
          />
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-navy-950">
              GSC 2027 Doctor Portal
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Feb 3–6, 2027 · Carefree, Arizona
            </p>
          </div>
          <div className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-slate-50 border border-slate-200/80 mx-auto">
            <img
              src="/images/dr-marshall-dickholtz-jr.jpg"
              alt="Dr. Marshall Dickholtz Jr."
              className="w-7 h-7 rounded-full object-cover object-top border border-gold-300"
            />
            <span className="text-[11px] font-semibold text-navy-900 whitespace-nowrap">
              Honoring Dr.&nbsp;Marshall Dickholtz&nbsp;Jr.
            </span>
          </div>
        </div>

        <div className="p-7 space-y-5">
          {/* STATE A: Signed in with Google, awaiting Admin approval or Denied */}
          {auth.authenticated && auth.user && (
            <div className="space-y-5 text-center">
              <div className="flex flex-col items-center gap-2">
                {auth.user.picture ? (
                  <img
                    src={auth.user.picture}
                    alt={auth.user.name}
                    className="w-16 h-16 rounded-full border-2 border-gold-300 shadow-sm"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-full bg-navy-100 text-navy-800 font-bold text-xl flex items-center justify-center">
                    {auth.user.name.slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div>
                  <p className="text-base font-bold text-navy-950">{auth.user.name}</p>
                  <p className="text-xs text-slate-500">{auth.user.email}</p>
                </div>
              </div>

              {auth.user.accessLevel === 'denied' ? (
                <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 text-left space-y-1.5">
                  <div className="flex items-center gap-2 text-rose-800 font-bold text-sm">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    Access Not Granted
                  </div>
                  <p className="text-xs text-rose-700 leading-relaxed">
                    Your Google account does not currently have access to the GSC 2027 Portal.
                    Please contact <strong>Lisa Dickholtz (GSC Chair)</strong> or{' '}
                    <strong>Dr. Daiki Ishiyama (GSC Director)</strong> if you believe this is an
                    error.
                  </p>
                </div>
              ) : (
                <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 text-left space-y-1.5">
                  <div className="flex items-center gap-2 text-amber-900 font-bold text-sm">
                    <Clock className="w-4 h-4 shrink-0 text-amber-600" />
                    Pending Admin Access Approval
                  </div>
                  <p className="text-xs text-amber-800 leading-relaxed">
                    You are signed in with Google! Your account is now in the GSC 2027 approval
                    queue. Portal Administrators{' '}
                    <strong>Lisa Dickholtz (Chair of the GSC)</strong> or{' '}
                    <strong>Dr. Daiki Ishiyama (GSC Director)</strong> will assign your access
                    level shortly.
                  </p>
                </div>
              )}

              <div className="flex items-center gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={busy}
                  onClick={onRefresh}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} />
                  Check Approval Status
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleSignOut}
                  className="py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
              </div>
            </div>
          )}

          {/* STATE B: Not authenticated + Google Client ID IS configured */}
          {!auth.authenticated && auth.googleClientId && (
            <div className="space-y-5 text-center">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-navy-50 text-navy-800 text-[11px] font-bold">
                  <Lock className="w-3 h-3 text-gold-600" />
                  Private Member Portal
                </div>
                <h2 className="text-lg font-extrabold text-navy-950">
                  Sign in with your Google Account
                </h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  GSC 2027 members must sign in with Google to access the event details, directory,
                  certification progress, and remote session tracker. Access levels are managed by{' '}
                  <strong>Lisa Dickholtz</strong> &amp; <strong>Dr. Daiki Ishiyama</strong>.
                </p>
              </div>

              {error && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-800 text-left flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <div className="flex flex-col items-center justify-center py-2 min-h-[52px]">
                <div ref={btnRef} />
                {!gsiReady && (
                  <span className="text-xs text-slate-400">Loading Google Sign-In...</span>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                Verified Google OAuth · Admin-Controlled Member Access
              </div>
            </div>
          )}

          {/* STATE C: Not authenticated + Google Client ID NOT YET configured (One-Time Admin Setup) */}
          {!auth.authenticated && !auth.googleClientId && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 space-y-1.5">
                <div className="flex items-center gap-2 text-amber-900 font-bold text-xs">
                  <KeyRound className="w-4 h-4 text-amber-700 shrink-0" />
                  One-Time Admin Setup: Connect Google Sign-In
                </div>
                <p className="text-[11.5px] text-amber-800 leading-relaxed">
                  To activate real Google Account Login for GSC 2027 members, create a{' '}
                  <strong>Google OAuth 2.0 Web Client ID</strong> in Google Cloud Console and add
                  this Authorized JavaScript Origin:
                </p>
                <div className="flex items-center justify-between gap-2 bg-white rounded-lg border border-amber-300 px-2.5 py-1.5 mt-1">
                  <code className="text-[11px] font-mono text-navy-900 truncate">{origin}</code>
                  <button
                    type="button"
                    onClick={copyOrigin}
                    className="text-[11px] font-bold text-navy-800 hover:text-gold-600 inline-flex items-center gap-1 shrink-0"
                  >
                    {copiedOrigin ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-600" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        Copy
                      </>
                    )}
                  </button>
                </div>
              </div>

              {error && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-800 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSaveClientId} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-navy-900 mb-1">
                    Google OAuth Web Client ID
                  </label>
                  <input
                    type="text"
                    required
                    value={clientIdInput}
                    onChange={(e) => setClientIdInput(e.target.value)}
                    placeholder="1234567890-xxxx.apps.googleusercontent.com"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-navy-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-navy-900 mb-1">
                    Admin Setup Code (Lisa Dickholtz / Dr. Daiki)
                  </label>
                  <input
                    type="password"
                    required
                    value={setupCode}
                    onChange={(e) => setSetupCode(e.target.value)}
                    placeholder="Enter admin setup code"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-navy-500"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-2.5 px-4 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-xs font-bold shadow-sm transition-colors disabled:opacity-50"
                >
                  {busy ? 'Activating Google Sign-In...' : 'Save & Activate Google Sign-In'}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>

      <p className="mt-5 text-[11px] text-slate-400 text-center">
        GSC 2027 · Chair: Lisa Dickholtz · Director: Dr. Daiki Ishiyama
      </p>
    </div>
  );
};
