import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Loader2, ShieldCheck, UserCheck } from 'lucide-react';
import { apiClient } from '../api/client';
import type { AuthSession, StaffRole } from '../types/visitor';
import {
  mountGoogleSignInButton,
  openGoogleSignInPopup,
  resolveGoogleClientId,
} from '../utils/googleAuth';

interface AuthPortalViewProps {
  hasAdmins: boolean;
  googleClientId?: string;
  onAuthComplete: (session: AuthSession) => Promise<void>;
}

type AuthMode = 'visitor' | 'admin_login' | 'admin_register';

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
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [gsiReady, setGsiReady] = useState(false);

  // Visitor registration fields
  const [visitorName, setVisitorName] = useState('');
  const [visitorEmail, setVisitorEmail] = useState('');

  // Admin login fields
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Admin registration fields
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regRole, setRegRole] = useState<StaffRole>(
    hasAdmins ? 'Front Desk Reception' : 'System Administrator'
  );
  const [regGate, setRegGate] = useState('Main Campus Gate');
  const [regInviteCode, setRegInviteCode] = useState('');

  const googleBtnRef = useRef<HTMLDivElement | null>(null);
  const resolvedClientId = resolveGoogleClientId(googleClientId);
  const googleConfigured = resolvedClientId.length > 0;

  const regRoleRef = useRef(regRole);
  const regGateRef = useRef(regGate);
  const regInviteRef = useRef(regInviteCode);
  regRoleRef.current = regRole;
  regGateRef.current = regGate;
  regInviteRef.current = regInviteCode;

  useEffect(() => {
    setError(null);
  }, [mode]);

  useEffect(() => {
    if (!googleConfigured || !googleBtnRef.current) {
      setGsiReady(false);
      return;
    }
    let active = true;

    const btnText =
      mode === 'visitor'
        ? 'continue_with'
        : mode === 'admin_register'
        ? 'signup_with'
        : 'signin_with';

    void mountGoogleSignInButton(
      googleBtnRef.current,
      resolvedClientId,
      async (credential) => {
        if (!active) return;
        setError(null);
        setSubmitting(true);
        try {
          const { session } = await apiClient.signInWithGoogle({
            credential,
            mode: mode === 'visitor' ? 'visitor' : 'admin',
            inviteCode: mode === 'admin_register' ? regInviteRef.current.trim() : undefined,
            role: mode === 'admin_register' ? regRoleRef.current : undefined,
            gateAssignment: mode === 'admin_register' ? regGateRef.current : undefined,
          });
          await onAuthComplete(session);
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Google sign-in failed.');
        } finally {
          setSubmitting(false);
        }
      },
      btnText
    )
      .then((mounted) => {
        if (active) setGsiReady(mounted);
      })
      .catch(() => {
        if (active) setGsiReady(false);
      });

    return () => {
      active = false;
    };
  }, [googleConfigured, resolvedClientId, mode, onAuthComplete]);

  const handleGooglePopupSignIn = async () => {
    setError(null);
    setSubmitting(true);
    try {
      const accessToken = await openGoogleSignInPopup(resolvedClientId);
      const { session } = await apiClient.signInWithGoogle({
        accessToken,
        mode: mode === 'visitor' ? 'visitor' : 'admin',
        inviteCode: mode === 'admin_register' ? regInviteCode.trim() : undefined,
        role: mode === 'admin_register' ? regRole : undefined,
        gateAssignment: mode === 'admin_register' ? regGate : undefined,
      });
      await onAuthComplete(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVisitorSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!visitorName.trim() || !visitorEmail.trim()) {
      setError('Enter your full name and email address to register.');
      return;
    }
    setSubmitting(true);
    try {
      const { session } = await apiClient.signInVisitor(
        visitorName.trim(),
        visitorEmail.trim()
      );
      await onAuthComplete(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to register visitor account.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const { session } = await apiClient.loginAdmin(loginEmail.trim(), loginPassword);
      await onAuthComplete(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Administrator sign-in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdminRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const { session } = await apiClient.registerAdmin({
        name: regName.trim(),
        email: regEmail.trim(),
        password: regPassword,
        role: hasAdmins ? regRole : 'System Administrator',
        gateAssignment: regGate.trim() || 'Main Campus Gate',
        inviteCode: hasAdmins ? regInviteCode.trim() : undefined,
      });
      await onAuthComplete(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Administrator registration failed.');
    } finally {
      setSubmitting(false);
    }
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
            Visitor Registration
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
          <button
            type="button"
            onClick={() => setMode('admin_register')}
            className={`whitespace-nowrap shrink-0 transition-colors ${
              mode === 'admin_register'
                ? 'text-[#13294B] underline underline-offset-4'
                : 'hover:text-[#111827]'
            }`}
          >
            Admin Registration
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
                Visitor registration and administrative clearance
              </h1>
              <p className="text-sm text-[#4B5563] leading-relaxed">
                External guests can register directly with Google to submit visit requests and
                download approved QR passes. Administrative controls are restricted to registered
                campus staff.
              </p>
            </div>

            <div className="border-t border-[#E2E6EC] pt-4 space-y-3 text-xs text-[#4B5563]">
              <div className="flex items-start gap-2.5">
                <UserCheck className="w-4 h-4 text-[#13294B] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <div className="font-medium text-[#111827]">Direct Visitor Self-Service</div>
                  <p className="mt-0.5">
                    Sign in with Google or visitor credentials to request host approval and access
                    your personal pass history.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[#13294B] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <div className="font-medium text-[#111827]">Role-Isolated Admin Console</div>
                  <p className="mt-0.5">
                    {hasAdmins
                      ? 'New staff administrators require an Admin Invite Code or pre-authorized Google account.'
                      : 'No administrator accounts are registered yet. Register the initial System Administrator account.'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Auth Card */}
          <div className="lg:col-span-7 bg-white border border-[#E2E6EC] rounded-lg overflow-hidden">
            <div className="px-5 pt-4 pb-0 border-b border-[#E2E6EC] flex items-center gap-2 overflow-x-auto">
              <button
                type="button"
                onClick={() => setMode('visitor')}
                className={`px-3 py-2.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  mode === 'visitor'
                    ? 'border-[#13294B] text-[#111827]'
                    : 'border-transparent text-[#6B7280] hover:text-[#111827]'
                }`}
              >
                Visitor Registration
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
              <button
                type="button"
                onClick={() => setMode('admin_register')}
                className={`px-3 py-2.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  mode === 'admin_register'
                    ? 'border-[#13294B] text-[#111827]'
                    : 'border-transparent text-[#6B7280] hover:text-[#111827]'
                }`}
              >
                Admin Registration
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

              {/* Invite code shown above Google button when registering additional admins */}
              {mode === 'admin_register' && hasAdmins && (
                <div className="mb-4">
                  <label htmlFor="adm-invite" className="block text-xs font-medium text-[#374151] mb-1">
                    Admin Invite Code
                  </label>
                  <input
                    id="adm-invite"
                    type="text"
                    required
                    value={regInviteCode}
                    onChange={(e) => setRegInviteCode(e.target.value)}
                    placeholder="ADM-XXXXXX"
                    className="w-full px-3 py-2 text-sm font-mono uppercase border border-[#D1D5DB] rounded-md"
                  />
                </div>
              )}

              {/* Google Identity Services + OAuth2 Popup Sign-In Slot */}
              <div className="mb-5">
                {googleConfigured ? (
                  <div className="space-y-2">
                    <div className="relative min-h-[42px]">
                      <div
                        ref={googleBtnRef}
                        className={
                          gsiReady
                            ? 'w-full min-h-[42px]'
                            : 'w-full h-0 overflow-hidden opacity-0 pointer-events-none'
                        }
                      />
                      {!gsiReady && (
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => void handleGooglePopupSignIn()}
                          className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-2.5 text-xs font-medium text-[#111827] bg-white border border-[#D1D5DB] rounded-md hover:bg-[#F9FAFB] disabled:opacity-60 transition-colors"
                        >
                          {submitting ? (
                            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                          ) : (
                            <GoogleGlyph />
                          )}
                          <span>
                            {mode === 'admin_register'
                              ? 'Register with Google'
                              : 'Continue with Google'}
                          </span>
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6B7280]">
                      <span>
                        {mode === 'visitor'
                          ? 'Instant registration and sign-in with your Google account.'
                          : mode === 'admin_register'
                          ? hasAdmins
                            ? 'Enter the Admin Invite Code above before continuing with Google.'
                            : 'First System Administrator account can be registered directly with Google.'
                          : 'Authorized campus administrators can sign in directly with Google.'}
                      </span>
                      {gsiReady && (
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => void handleGooglePopupSignIn()}
                          className="text-[#13294B] hover:underline whitespace-nowrap"
                        >
                          Use popup sign-in
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="p-3.5 rounded-md border border-[#E2E6EC] bg-[#F9FAFB] text-xs text-[#4B5563] space-y-1">
                    <div className="font-medium text-[#111827]">Google Sign-In not yet active</div>
                    <p>
                      Set <code className="font-mono text-[#111827]">VITE_GOOGLE_CLIENT_ID</code>{' '}
                      or <code className="font-mono text-[#111827]">GOOGLE_CLIENT_ID</code> in your
                      environment variables and add{' '}
                      <code className="font-mono text-[#111827] break-all">{currentOrigin}</code> to
                      Authorized JavaScript origins in Google Cloud Console.
                    </p>
                  </div>
                )}
              </div>

              <div className="relative flex items-center py-2 mb-4">
                <div className="flex-grow border-t border-[#E2E6EC]" />
                <span className="shrink mx-3 text-[11px] text-[#6B7280]">
                  or continue with email
                </span>
                <div className="flex-grow border-t border-[#E2E6EC]" />
              </div>

              <AnimatePresence mode="wait">
                {mode === 'visitor' && (
                  <motion.form
                    key="visitor-form"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                    onSubmit={(e) => void handleVisitorSubmit(e)}
                    className="space-y-4"
                    noValidate
                  >
                    <div>
                      <label htmlFor="vis-name" className="block text-xs font-medium text-[#374151] mb-1">
                        Full Name
                      </label>
                      <input
                        id="vis-name"
                        type="text"
                        required
                        value={visitorName}
                        onChange={(e) => setVisitorName(e.target.value)}
                        placeholder="Your full name"
                        className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-md"
                      />
                    </div>

                    <div>
                      <label htmlFor="vis-email" className="block text-xs font-medium text-[#374151] mb-1">
                        Email Address
                      </label>
                      <input
                        id="vis-email"
                        type="email"
                        required
                        value={visitorEmail}
                        onChange={(e) => setVisitorEmail(e.target.value)}
                        placeholder="visitor@organization.com"
                        className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-md"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-white bg-[#13294B] rounded-md hover:bg-[#1B3A6B] disabled:opacity-60 transition-colors"
                    >
                      {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
                      <span>{submitting ? 'Opening Visitor Portal...' : 'Register & Continue as Visitor'}</span>
                    </button>
                  </motion.form>
                )}

                {mode === 'admin_login' && (
                  <motion.form
                    key="admin-login-form"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                    onSubmit={(e) => void handleAdminLogin(e)}
                    className="space-y-4"
                    noValidate
                  >
                    <div>
                      <label htmlFor="adm-login-email" className="block text-xs font-medium text-[#374151] mb-1">
                        Administrator Email
                      </label>
                      <input
                        id="adm-login-email"
                        type="email"
                        required
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        placeholder="security@institution.edu"
                        className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-md"
                      />
                    </div>

                    <div>
                      <label htmlFor="adm-login-pw" className="block text-xs font-medium text-[#374151] mb-1">
                        Password
                      </label>
                      <input
                        id="adm-login-pw"
                        type="password"
                        required
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="Enter password"
                        className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-md"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-white bg-[#13294B] rounded-md hover:bg-[#1B3A6B] disabled:opacity-60 transition-colors"
                    >
                      {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
                      <span>{submitting ? 'Verifying Credentials...' : 'Sign In to Admin Console'}</span>
                    </button>
                  </motion.form>
                )}

                {mode === 'admin_register' && (
                  <motion.form
                    key="admin-register-form"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                    onSubmit={(e) => void handleAdminRegister(e)}
                    className="space-y-3.5"
                    noValidate
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label htmlFor="adm-reg-name" className="block text-xs font-medium text-[#374151] mb-1">
                          Full Name
                        </label>
                        <input
                          id="adm-reg-name"
                          type="text"
                          required
                          value={regName}
                          onChange={(e) => setRegName(e.target.value)}
                          placeholder="Staff full name"
                          className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-md"
                        />
                      </div>

                      <div>
                        <label htmlFor="adm-reg-email" className="block text-xs font-medium text-[#374151] mb-1">
                          Institutional Email
                        </label>
                        <input
                          id="adm-reg-email"
                          type="email"
                          required
                          value={regEmail}
                          onChange={(e) => setRegEmail(e.target.value)}
                          placeholder="staff@institution.edu"
                          className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-md"
                        />
                      </div>

                      <div>
                        <label htmlFor="adm-reg-role" className="block text-xs font-medium text-[#374151] mb-1">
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
                        <label htmlFor="adm-reg-gate" className="block text-xs font-medium text-[#374151] mb-1">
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

                    <div>
                      <label htmlFor="adm-reg-pw" className="block text-xs font-medium text-[#374151] mb-1">
                        Password (minimum 8 characters)
                      </label>
                      <input
                        id="adm-reg-pw"
                        type="password"
                        required
                        minLength={8}
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder="Create strong administrator password"
                        className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-md"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-white bg-[#13294B] rounded-md hover:bg-[#1B3A6B] disabled:opacity-60 transition-colors"
                    >
                      {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
                      <span>
                        {submitting
                          ? 'Registering Administrator...'
                          : hasAdmins
                          ? 'Register Administrator Account'
                          : 'Create Primary System Administrator'}
                      </span>
                    </button>
                  </motion.form>
                )}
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
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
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
