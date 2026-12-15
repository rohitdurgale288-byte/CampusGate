import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronDown, ChevronUp, Loader2, ShieldCheck, UserCheck } from 'lucide-react';
import { apiClient } from '../api/client';
import type { AuthSession, StaffRole } from '../types/visitor';
import {
  loadGoogleIdentityScript,
  openGoogleSignInPopupSync,
  resolveGoogleClientId,
} from '../utils/googleAuth';

interface AuthPortalViewProps {
  hasAdmins: boolean;
  googleClientId?: string;
  onAuthComplete: (session: AuthSession) => Promise<void>;
}

type AuthMode = 'visitor' | 'admin_login';

const STAFF_ROLES: StaffRole[] = [
  'Front Desk Reception',
  'Campus Security',
  'Facilities Manager',
  'System Administrator',
];

export function AuthPortalView({
  hasAdmins,
  googleClientId,
  onAuthComplete,
}: AuthPortalViewProps) {
  const [mode, setMode] = useState<AuthMode>('visitor');
  const [showAdminRegister, setShowAdminRegister] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [googleScriptLoaded, setGoogleScriptLoaded] = useState(false);

  // Admin registration configuration (hidden under Admin Sign In)
  const [regRole, setRegRole] = useState<StaffRole>(
    hasAdmins ? 'Front Desk Reception' : 'System Administrator'
  );
  const [regGate, setRegGate] = useState('Main Campus Gate');
  const [regInviteCode, setRegInviteCode] = useState('');

  const resolvedClientId = resolveGoogleClientId(googleClientId);
  const googleConfigured = resolvedClientId.length > 0;

  useEffect(() => {
    setError(null);
    if (mode !== 'admin_login') {
      setShowAdminRegister(false);
    }
  }, [mode]);

  useEffect(() => {
    if (!googleConfigured) return;
    let active = true;
    void loadGoogleIdentityScript()
      .then(() => {
        if (active) setGoogleScriptLoaded(true);
      })
      .catch(() => {
        if (active) setGoogleScriptLoaded(false);
      });
    return () => {
      active = false;
    };
  }, [googleConfigured]);

  const handleGoogleAuth = (isAdminRegisterFlow: boolean) => {
    setError(null);
    setSubmitting(true);
    openGoogleSignInPopupSync(
      resolvedClientId,
      (accessToken) => {
        void (async () => {
          try {
            const { session } = await apiClient.signInWithGoogle({
              accessToken,
              mode: mode === 'visitor' ? 'visitor' : 'admin',
              inviteCode: isAdminRegisterFlow ? regInviteCode.trim() : undefined,
              role: isAdminRegisterFlow
                ? hasAdmins
                  ? regRole
                  : 'System Administrator'
                : undefined,
              gateAssignment: isAdminRegisterFlow
                ? regGate.trim() || 'Main Campus Gate'
                : undefined,
            });
            await onAuthComplete(session);
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Google sign-in failed.');
          } finally {
            setSubmitting(false);
          }
        })();
      },
      (errMsg) => {
        setSubmitting(false);
        setError(errMsg);
      }
    );
  };

  const currentOrigin = typeof window !== 'undefined' ? window.location.origin : '';

  return (
    <div className="min-h-screen bg-[#F6F7F9] flex flex-col">
      <header className="h-14 bg-white border-b border-[#E2E6EC] px-6 flex items-center justify-between gap-8">
        <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
          <div className="w-7 h-7 rounded bg-[#13294B] text-white flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
          </div>
          <span className="font-semibold text-sm text-[#111827] tracking-tight">
            Campus Visitor Management System
          </span>
        </div>

        <nav className="flex items-center gap-5 text-xs font-medium text-[#4B5563]">
          <button
            type="button"
            onClick={() => setMode('visitor')}
            className={`whitespace-nowrap shrink-0 transition-colors ${
              mode === 'visitor' ? 'text-[#13294B] underline underline-offset-4' : 'hover:text-[#111827]'
            }`}
          >
            Visitor Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode('admin_login')}
            className={`whitespace-nowrap shrink-0 transition-colors ${
              mode === 'admin_login'
                ? 'text-[#13294B] underline underline-offset-4'
                : 'hover:text-[#111827]'
            }`}
          >
            Admin Sign In
          </button>
        </nav>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Institutional Context Panel */}
          <div className="lg:col-span-5 space-y-5 pt-2">
            <div className="space-y-2">
              <p className="text-xs font-medium text-[#13294B]">
                Campus Access & Security Portal
              </p>
              <h1 className="text-2xl font-semibold text-[#111827] tracking-tight leading-snug">
                Google-verified campus access and administration
              </h1>
              <p className="text-sm text-[#4B5563] leading-relaxed">
                Visitors sign in with Google to submit visit requests and download approved QR
                passes. Administrative access is restricted to authorized campus staff accounts.
              </p>
            </div>

            <div className="border-t border-[#E2E6EC] pt-4 space-y-3 text-xs text-[#4B5563]">
              <div className="flex items-start gap-2.5">
                <UserCheck className="w-4 h-4 text-[#13294B] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <div className="font-medium text-[#111827]">Visitor Self-Service Portal</div>
                  <p className="mt-0.5">
                    Continue with your Google account to register upcoming visits and track host
                    approval status.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[#13294B] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <div className="font-medium text-[#111827]">Authorized Admin Console</div>
                  <p className="mt-0.5">
                    Staff reception and security consoles require an authorized institutional Google
                    account.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Auth Card */}
          <div className="lg:col-span-7 bg-white border border-[#E2E6EC] rounded-lg overflow-hidden">
            <div className="px-5 pt-4 pb-0 border-b border-[#E2E6EC] flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMode('visitor')}
                className={`px-3 py-2.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  mode === 'visitor'
                    ? 'border-[#13294B] text-[#111827]'
                    : 'border-transparent text-[#6B7280] hover:text-[#111827]'
                }`}
              >
                Visitor Sign In
              </button>
              <button
                type="button"
                onClick={() => setMode('admin_login')}
                className={`px-3 py-2.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  mode === 'admin_login'
                    ? 'border-[#13294B] text-[#111827]'
                    : 'border-transparent text-[#6B7280] hover:text-[#111827]'
                }`}
              >
                Admin Sign In
              </button>
            </div>

            <div className="p-6">
              {error && (
                <div
                  role="alert"
                  className="mb-4 p-3 text-xs text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-md"
                >
                  {error}
                </div>
              )}

              <AnimatePresence mode="wait">
                <motion.div
                  key={mode}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  className="space-y-5"
                >
                  {mode === 'visitor' ? (
                    <div className="space-y-1">
                      <h2 className="text-sm font-semibold text-[#111827]">
                        Visitor Access with Google
                      </h2>
                      <p className="text-xs text-[#6B7280]">
                        Sign in with your Google account to submit a campus visit request and access
                        approved passes.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <h2 className="text-sm font-semibold text-[#111827]">
                        Administrator Console Sign In
                      </h2>
                      <p className="text-xs text-[#6B7280]">
                        Sign in using your authorized campus administrator Google account to manage
                        gates, approvals, and visitor logs.
                      </p>
                    </div>
                  )}

                  {googleConfigured ? (
                    <div className="space-y-2.5">
                      {!(mode === 'admin_login' && showAdminRegister) && (
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => handleGoogleAuth(false)}
                          className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-2.5 text-xs font-medium text-white bg-[#13294B] rounded-md hover:bg-[#1B3A6B] disabled:opacity-60 transition-colors"
                        >
                          {submitting ? (
                            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                          ) : (
                            <span className="w-5 h-5 rounded-sm bg-white flex items-center justify-center shrink-0">
                              <GoogleGlyph />
                            </span>
                          )}
                          <span>
                            {submitting
                              ? 'Authenticating with Google...'
                              : mode === 'admin_login'
                              ? 'Sign in with Google (Admin)'
                              : 'Continue with Google'}
                          </span>
                        </button>
                      )}

                      {!googleScriptLoaded && (
                        <p className="text-[11px] text-[#6B7280]">
                          Initializing Google Sign-In service...
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="p-3.5 rounded-md border border-[#E2E6EC] bg-[#F9FAFB] text-xs text-[#4B5563] space-y-1">
                      <div className="font-medium text-[#111827]">Google Sign-In required</div>
                      <p>
                        Set <code className="font-mono text-[#111827]">GOOGLE_CLIENT_ID</code> or{' '}
                        <code className="font-mono text-[#111827]">VITE_GOOGLE_CLIENT_ID</code> in
                        environment variables and add{' '}
                        <code className="font-mono text-[#111827] break-all">{currentOrigin}</code>{' '}
                        under Authorized JavaScript origins in Google Cloud Console.
                      </p>
                    </div>
                  )}

                  {/* Hidden Admin Registration tucked inside Admin Sign In */}
                  {mode === 'admin_login' && (
                    <div className="pt-3 border-t border-[#E2E6EC]">
                      <button
                        type="button"
                        onClick={() => {
                          setError(null);
                          setShowAdminRegister((prev) => !prev);
                        }}
                        aria-expanded={showAdminRegister}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4B5563] hover:text-[#111827] transition-colors"
                      >
                        <span>Admin registration</span>
                        {showAdminRegister ? (
                          <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                      </button>

                      <AnimatePresence initial={false}>
                        {showAdminRegister && (
                          <motion.div
                            initial={{ opacity: 0, y: 4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4 }}
                            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                            className="mt-4 space-y-3.5"
                          >
                            <p className="text-xs text-[#6B7280]">
                              {hasAdmins
                                ? 'Authorized staff or invite-code holders can register an administrator Google account.'
                                : 'Select your desk assignment and verify with Google to register the primary administrator.'}
                            </p>

                            {hasAdmins && (
                              <div>
                                <label
                                  htmlFor="adm-invite"
                                  className="block text-xs font-medium text-[#374151] mb-1"
                                >
                                  Admin Invite Code (for invited staff)
                                </label>
                                <input
                                  id="adm-invite"
                                  type="text"
                                  value={regInviteCode}
                                  onChange={(e) => setRegInviteCode(e.target.value)}
                                  placeholder="ADM-XXXXXX"
                                  className="w-full px-3 py-2 text-sm font-mono uppercase border border-[#D1D5DB] rounded-md"
                                />
                              </div>
                            )}

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                              <div>
                                <label
                                  htmlFor="adm-reg-role"
                                  className="block text-xs font-medium text-[#374151] mb-1"
                                >
                                  Staff Role
                                </label>
                                <select
                                  id="adm-reg-role"
                                  value={hasAdmins ? regRole : 'System Administrator'}
                                  disabled={!hasAdmins}
                                  onChange={(e) => setRegRole(e.target.value as StaffRole)}
                                  className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-md bg-white disabled:bg-[#F9FAFB]"
                                >
                                  {STAFF_ROLES.map((r) => (
                                    <option key={r} value={r}>
                                      {r}
                                    </option>
                                  ))}
                                </select>
                              </div>

                              <div>
                                <label
                                  htmlFor="adm-reg-gate"
                                  className="block text-xs font-medium text-[#374151] mb-1"
                                >
                                  Assigned Gate or Desk
                                </label>
                                <input
                                  id="adm-reg-gate"
                                  type="text"
                                  value={regGate}
                                  onChange={(e) => setRegGate(e.target.value)}
                                  placeholder="Main Campus Gate"
                                  className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-md"
                                />
                              </div>
                            </div>

                            {googleConfigured && (
                              <button
                                type="button"
                                disabled={submitting}
                                onClick={() => handleGoogleAuth(true)}
                                className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-2.5 text-xs font-medium text-white bg-[#13294B] rounded-md hover:bg-[#1B3A6B] disabled:opacity-60 transition-colors"
                              >
                                {submitting ? (
                                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                                ) : (
                                  <span className="w-5 h-5 rounded-sm bg-white flex items-center justify-center shrink-0">
                                    <GoogleGlyph />
                                  </span>
                                )}
                                <span>
                                  {submitting
                                    ? 'Registering with Google...'
                                    : 'Register Admin with Google'}
                                </span>
                              </button>
                            )}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

function GoogleGlyph() {
  return (
    <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}
