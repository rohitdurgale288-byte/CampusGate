import React, { useEffect, useRef, useState } from 'react';
import { Lock, ShieldCheck, User, UserCheck } from 'lucide-react';
import { AdminAccount, AuthSession, StaffRole } from '../types/visitor';
import {
  generateAdminInviteCode,
  generateSaltHex,
  hashPassword,
  verifyPassword,
} from '../utils/authCrypto';
import {
  decodeGoogleJwtPayload,
  getConfiguredGoogleClientId,
  loadGoogleIdentityScript,
} from '../utils/googleAuth';

interface AuthPortalViewProps {
  admins: AdminAccount[];
  adminInviteCode: string;
  onLoginSuccess: (session: AuthSession) => void;
  onRegisterAdmin: (admin: AdminAccount, generatedInviteCode?: string) => void;
}

export function AuthPortalView({
  admins,
  adminInviteCode,
  onLoginSuccess,
  onRegisterAdmin,
}: AuthPortalViewProps) {
  const [portalMode, setPortalMode] = useState<'visitor' | 'admin'>('visitor');
  const [adminTab, setAdminTab] = useState<'signin' | 'register'>(() =>
    admins.length === 0 ? 'register' : 'signin'
  );

  // Visitor standard registration/sign-in state
  const [visName, setVisName] = useState('');
  const [visEmail, setVisEmail] = useState('');
  const [visError, setVisError] = useState('');

  // Admin sign-in state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  // Admin registration state
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regRole, setRegRole] = useState<StaffRole>('Campus Administrator');
  const [regGate, setRegGate] = useState('Main Reception');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');
  const [regInviteCode, setRegInviteCode] = useState('');
  const [regAllowGoogle, setRegAllowGoogle] = useState(true);
  const [regError, setRegError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const googleBtnRef = useRef<HTMLDivElement | null>(null);
  const googleClientId = getConfiguredGoogleClientId();

  // Keep latest callbacks accessible inside GIS callback without re-initializing excessively
  const latestRef = useRef({
    portalMode,
    adminTab,
    admins,
    adminInviteCode,
    regInviteCode,
    regRole,
    regGate,
    onLoginSuccess,
    onRegisterAdmin,
  });
  latestRef.current = {
    portalMode,
    adminTab,
    admins,
    adminInviteCode,
    regInviteCode,
    regRole,
    regGate,
    onLoginSuccess,
    onRegisterAdmin,
  };

  useEffect(() => {
    if (!googleClientId || !googleBtnRef.current) return;
    let active = true;

    loadGoogleIdentityScript().then((loaded) => {
      if (!active || !loaded || !googleBtnRef.current || !window.google?.accounts?.id) return;

      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: (response) => {
          if (!response.credential) return;
          const googleUser = decodeGoogleJwtPayload(response.credential);
          if (!googleUser) {
            setVisError('Unable to verify Google account token.');
            setLoginError('Unable to verify Google account token.');
            return;
          }

          const ctx = latestRef.current;
          const normalizedEmail = googleUser.email.toLowerCase();

          if (ctx.portalMode === 'visitor') {
            ctx.onLoginSuccess({
              type: 'visitor',
              name: googleUser.name,
              email: googleUser.email,
              authProvider: 'google',
            });
            return;
          }

          // Admin mode via Google Auth
          if (ctx.adminTab === 'signin') {
            const matchedAdmin = ctx.admins.find(
              (a) => a.email.toLowerCase() === normalizedEmail
            );
            if (!matchedAdmin) {
              setLoginError(
                `${googleUser.email} is not registered as a campus administrator. Use Visitor Access or register in Admin Registration.`
              );
              return;
            }
            if (!matchedAdmin.allowGoogleSignIn) {
              setLoginError(
                'Google Sign-In is disabled for this administrator account. Sign in with password.'
              );
              return;
            }
            ctx.onLoginSuccess({
              type: 'admin',
              name: matchedAdmin.name,
              email: matchedAdmin.email,
              authProvider: 'google',
              role: matchedAdmin.role,
              gateAssignment: matchedAdmin.gateAssignment,
              adminId: matchedAdmin.id,
            });
          } else {
            // Admin registration via Google Auth
            if (ctx.admins.length > 0) {
              if (
                !ctx.regInviteCode.trim() ||
                ctx.regInviteCode.trim().toUpperCase() !== ctx.adminInviteCode.toUpperCase()
              ) {
                setRegError(
                  'Enter a valid Admin Invite Code before registering an admin account with Google.'
                );
                return;
              }
            }
            const duplicate = ctx.admins.find(
              (a) => a.email.toLowerCase() === normalizedEmail
            );
            if (duplicate) {
              setRegError('An administrator account with this Google email already exists.');
              return;
            }

            const newAdmin: AdminAccount = {
              id: `adm-${Date.now()}`,
              name: googleUser.name,
              email: googleUser.email,
              role: ctx.regRole,
              gateAssignment: ctx.regGate.trim() || 'Main Reception',
              passwordHash: '',
              passwordSalt: '',
              allowGoogleSignIn: true,
              createdAt: new Date().toISOString(),
            };
            const generatedCode =
              ctx.admins.length === 0 ? generateAdminInviteCode() : undefined;
            ctx.onRegisterAdmin(newAdmin, generatedCode);
            ctx.onLoginSuccess({
              type: 'admin',
              name: newAdmin.name,
              email: newAdmin.email,
              authProvider: 'google',
              role: newAdmin.role,
              gateAssignment: newAdmin.gateAssignment,
              adminId: newAdmin.id,
            });
          }
        },
      });

      googleBtnRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: 'outline',
        size: 'large',
        width: 340,
        text: portalMode === 'visitor' ? 'continue_with' : 'signin_with',
      });
    });

    return () => {
      active = false;
    };
  }, [googleClientId, portalMode, adminTab]);

  const handleVisitorFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!visName.trim()) {
      setVisError('Full name is required.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(visEmail.trim())) {
      setVisError('Enter a valid email address.');
      return;
    }
    setVisError('');
    onLoginSuccess({
      type: 'visitor',
      name: visName.trim(),
      email: visEmail.trim(),
      authProvider: 'visitor_form',
    });
  };

  const handleAdminSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    const emailLower = loginEmail.trim().toLowerCase();
    const matched = admins.find((a) => a.email.toLowerCase() === emailLower);
    if (!matched) {
      setLoginError('No administrator account found for this email.');
      return;
    }
    if (!matched.passwordHash) {
      setLoginError('This admin account uses Google Sign-In.');
      return;
    }
    const valid = await verifyPassword(loginPassword, matched.passwordSalt, matched.passwordHash);
    if (!valid) {
      setLoginError('Incorrect password.');
      return;
    }
    onLoginSuccess({
      type: 'admin',
      name: matched.name,
      email: matched.email,
      authProvider: 'credentials',
      role: matched.role,
      gateAssignment: matched.gateAssignment,
      adminId: matched.id,
    });
  };

  const handleAdminRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError('');

    if (!regName.trim()) {
      setRegError('Administrator full name is required.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(regEmail.trim())) {
      setRegError('Enter a valid institutional email address.');
      return;
    }
    if (admins.length > 0) {
      if (
        !regInviteCode.trim() ||
        regInviteCode.trim().toUpperCase() !== adminInviteCode.toUpperCase()
      ) {
        setRegError('Invalid or missing Admin Invite Code.');
        return;
      }
    }
    if (admins.some((a) => a.email.toLowerCase() === regEmail.trim().toLowerCase())) {
      setRegError('An administrator account with this email already exists.');
      return;
    }
    if (regPassword.length < 8) {
      setRegError('Password must be at least 8 characters.');
      return;
    }
    if (regPassword !== regConfirm) {
      setRegError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const salt = generateSaltHex();
      const hash = await hashPassword(regPassword, salt);
      const newAdmin: AdminAccount = {
        id: `adm-${Date.now()}`,
        name: regName.trim(),
        email: regEmail.trim(),
        role: regRole,
        gateAssignment: regGate.trim() || 'Main Reception',
        passwordHash: hash,
        passwordSalt: salt,
        allowGoogleSignIn: regAllowGoogle,
        createdAt: new Date().toISOString(),
      };
      const generatedCode = admins.length === 0 ? generateAdminInviteCode() : undefined;
      onRegisterAdmin(newAdmin, generatedCode);
      onLoginSuccess({
        type: 'admin',
        name: newAdmin.name,
        email: newAdmin.email,
        authProvider: 'credentials',
        role: newAdmin.role,
        gateAssignment: newAdmin.gateAssignment,
        adminId: newAdmin.id,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F7F9] flex flex-col">
      {/* Minimal Institutional Top Bar */}
      <header className="h-14 bg-white border-b border-[#E2E6EC] px-6 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded bg-[#13294B] text-white flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
          </div>
          <span className="font-semibold text-sm text-[#111827] tracking-tight whitespace-nowrap">
            Campus Visitor Management System
          </span>
        </div>

        <div className="inline-flex items-center p-0.5 bg-[#F1F5F9] rounded-md border border-[#E2E6EC]">
          <button
            type="button"
            onClick={() => {
              setPortalMode('visitor');
              setVisError('');
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
              portalMode === 'visitor'
                ? 'bg-white text-[#111827] shadow-xs'
                : 'text-[#6B7280] hover:text-[#111827]'
            }`}
          >
            <User className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Visitor Access</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setPortalMode('admin');
              setLoginError('');
              setRegError('');
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
              portalMode === 'admin'
                ? 'bg-white text-[#111827] shadow-xs'
                : 'text-[#6B7280] hover:text-[#111827]'
            }`}
          >
            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Admin Portal</span>
          </button>
        </div>
      </header>

      {/* Main Centered Auth Workspace */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-[440px] bg-white border border-[#E2E6EC] rounded-lg overflow-hidden">
          {portalMode === 'visitor' ? (
            <div className="p-6 space-y-5">
              <div>
                <h1 className="text-lg font-semibold text-[#111827]">
                  Visitor Registration & Pass Portal
                </h1>
                <p className="text-xs text-[#6B7280] mt-1">
                  Sign in with Google or enter your contact details to request a campus visit and download approved PDF passes.
                </p>
              </div>

              {/* Direct Google Authentication */}
              <div className="space-y-2.5">
                {googleClientId ? (
                  <div className="flex justify-center" ref={googleBtnRef} />
                ) : (
                  <div className="p-3.5 bg-[#F8FAFC] border border-[#E2E6EC] rounded-md text-xs text-[#4B5563] space-y-1">
                    <div className="font-medium text-[#111827]">Google Authentication</div>
                    <p>
                      Set <code className="font-mono text-[#111827]">VITE_GOOGLE_CLIENT_ID</code> in your environment to display the live Google Sign-In button.
                    </p>
                  </div>
                )}
              </div>

              <div className="relative flex items-center">
                <div className="flex-grow border-t border-[#E2E6EC]" />
                <span className="px-3 text-[11px] uppercase tracking-wider text-[#6B7280]">
                  or continue with email
                </span>
                <div className="flex-grow border-t border-[#E2E6EC]" />
              </div>

              <form onSubmit={handleVisitorFormSubmit} className="space-y-4" noValidate>
                <div>
                  <label htmlFor="portal-vis-name" className="block text-xs font-medium text-[#374151] mb-1">
                    Full Name
                  </label>
                  <input
                    id="portal-vis-name"
                    type="text"
                    value={visName}
                    onChange={(e) => setVisName(e.target.value)}
                    placeholder="Full legal name"
                    className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-md focus:outline-none focus:ring-2 focus:ring-[#13294B]/20 focus:border-[#13294B]"
                  />
                </div>

                <div>
                  <label htmlFor="portal-vis-email" className="block text-xs font-medium text-[#374151] mb-1">
                    Email Address
                  </label>
                  <input
                    id="portal-vis-email"
                    type="email"
                    value={visEmail}
                    onChange={(e) => setVisEmail(e.target.value)}
                    placeholder="visitor@example.com"
                    className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-md focus:outline-none focus:ring-2 focus:ring-[#13294B]/20 focus:border-[#13294B]"
                  />
                </div>

                {visError && <p className="text-xs text-[#B91C1C]">{visError}</p>}

                <button
                  type="submit"
                  className="w-full py-2.5 px-4 text-xs font-medium text-white bg-[#13294B] rounded-md hover:bg-[#1B3A6B] transition-colors"
                >
                  Continue to Visitor Portal
                </button>
              </form>
            </div>
          ) : (
            <div>
              {/* Admin Sub-Navigation */}
              <div className="grid grid-cols-2 border-b border-[#E2E6EC] bg-[#F8FAFC]">
                <button
                  type="button"
                  onClick={() => {
                    setAdminTab('signin');
                    setLoginError('');
                  }}
                  className={`py-3 text-xs font-semibold border-b-2 transition-colors ${
                    adminTab === 'signin'
                      ? 'border-[#13294B] text-[#111827] bg-white'
                      : 'border-transparent text-[#6B7280] hover:text-[#111827]'
                  }`}
                >
                  Admin Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAdminTab('register');
                    setRegError('');
                  }}
                  className={`py-3 text-xs font-semibold border-b-2 transition-colors ${
                    adminTab === 'register'
                      ? 'border-[#13294B] text-[#111827] bg-white'
                      : 'border-transparent text-[#6B7280] hover:text-[#111827]'
                  }`}
                >
                  Admin Registration
                </button>
              </div>

              {adminTab === 'signin' ? (
                <div className="p-6 space-y-5">
                  <div>
                    <h1 className="text-lg font-semibold text-[#111827]">
                      Administrator Sign In
                    </h1>
                    <p className="text-xs text-[#6B7280] mt-1">
                      Restricted to authorized campus security and reception administrators.
                    </p>
                  </div>

                  {googleClientId && (
                    <>
                      <div className="flex justify-center" ref={googleBtnRef} />
                      <div className="relative flex items-center">
                        <div className="flex-grow border-t border-[#E2E6EC]" />
                        <span className="px-3 text-[11px] uppercase tracking-wider text-[#6B7280]">
                          or admin credentials
                        </span>
                        <div className="flex-grow border-t border-[#E2E6EC]" />
                      </div>
                    </>
                  )}

                  {admins.length === 0 ? (
                    <div className="p-4 bg-[#F8FAFC] border border-[#E2E6EC] rounded-md text-xs text-[#4B5563] space-y-2">
                      <p className="font-medium text-[#111827]">No administrator accounts registered yet</p>
                      <p>Switch to Admin Registration to create the initial administrator account.</p>
                      <button
                        type="button"
                        onClick={() => setAdminTab('register')}
                        className="text-[#13294B] font-medium hover:underline"
                      >
                        Go to Admin Registration
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleAdminSignIn} className="space-y-4" noValidate>
                      <div>
                        <label htmlFor="adm-login-email" className="block text-xs font-medium text-[#374151] mb-1">
                          Administrator Email
                        </label>
                        <input
                          id="adm-login-email"
                          type="email"
                          value={loginEmail}
                          onChange={(e) => setLoginEmail(e.target.value)}
                          placeholder="admin@institution.edu"
                          className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-md focus:outline-none focus:ring-2 focus:ring-[#13294B]/20 focus:border-[#13294B]"
                        />
                      </div>

                      <div>
                        <label htmlFor="adm-login-pass" className="block text-xs font-medium text-[#374151] mb-1">
                          Password
                        </label>
                        <input
                          id="adm-login-pass"
                          type="password"
                          value={loginPassword}
                          onChange={(e) => setLoginPassword(e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-md focus:outline-none focus:ring-2 focus:ring-[#13294B]/20 focus:border-[#13294B]"
                        />
                      </div>

                      {loginError && <p className="text-xs text-[#B91C1C]">{loginError}</p>}

                      <button
                        type="submit"
                        className="w-full py-2.5 px-4 text-xs font-medium text-white bg-[#13294B] rounded-md hover:bg-[#1B3A6B] transition-colors"
                      >
                        Sign In to Admin Console
                      </button>
                    </form>
                  )}
                </div>
              ) : (
                <div className="p-6 space-y-4">
                  <div>
                    <h1 className="text-lg font-semibold text-[#111827] flex items-center gap-2">
                      <UserCheck className="w-4 h-4 text-[#13294B]" aria-hidden="true" />
                      <span>Admin Registration</span>
                    </h1>
                    <p className="text-xs text-[#6B7280] mt-1">
                      {admins.length === 0
                        ? 'Initial setup: create the primary campus administrator account.'
                        : 'Requires a valid Admin Invite Code issued by an existing administrator.'}
                    </p>
                  </div>

                  <form onSubmit={handleAdminRegister} className="space-y-3.5" noValidate>
                    {admins.length > 0 && (
                      <div>
                        <label htmlFor="adm-invite" className="block text-xs font-medium text-[#374151] mb-1">
                          Admin Invite Code <span className="text-[#B91C1C]">*</span>
                        </label>
                        <input
                          id="adm-invite"
                          type="text"
                          value={regInviteCode}
                          onChange={(e) => setRegInviteCode(e.target.value)}
                          placeholder="ADM-XXXX-XXXX"
                          className="w-full px-3 py-2 text-sm font-mono uppercase border border-[#D1D5DB] rounded-md focus:outline-none focus:ring-2 focus:ring-[#13294B]/20 focus:border-[#13294B]"
                        />
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="adm-reg-name" className="block text-xs font-medium text-[#374151] mb-1">
                          Full Name
                        </label>
                        <input
                          id="adm-reg-name"
                          type="text"
                          value={regName}
                          onChange={(e) => setRegName(e.target.value)}
                          placeholder="Administrator name"
                          className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-md focus:outline-none focus:ring-2 focus:ring-[#13294B]/20"
                        />
                      </div>
                      <div>
                        <label htmlFor="adm-reg-role" className="block text-xs font-medium text-[#374151] mb-1">
                          Staff Role
                        </label>
                        <select
                          id="adm-reg-role"
                          value={regRole}
                          onChange={(e) => setRegRole(e.target.value as StaffRole)}
                          className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#13294B]/20"
                        >
                          <option value="Campus Administrator">Campus Administrator</option>
                          <option value="Security Desk">Security Desk</option>
                          <option value="Department Host">Department Host</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="adm-reg-email" className="block text-xs font-medium text-[#374151] mb-1">
                          Institutional Email
                        </label>
                        <input
                          id="adm-reg-email"
                          type="email"
                          value={regEmail}
                          onChange={(e) => setRegEmail(e.target.value)}
                          placeholder="admin@institution.edu"
                          className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-md focus:outline-none focus:ring-2 focus:ring-[#13294B]/20"
                        />
                      </div>
                      <div>
                        <label htmlFor="adm-reg-gate" className="block text-xs font-medium text-[#374151] mb-1">
                          Assigned Desk / Gate
                        </label>
                        <input
                          id="adm-reg-gate"
                          type="text"
                          value={regGate}
                          onChange={(e) => setRegGate(e.target.value)}
                          placeholder="Main Reception"
                          className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-md focus:outline-none focus:ring-2 focus:ring-[#13294B]/20"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="adm-reg-pass" className="block text-xs font-medium text-[#374151] mb-1">
                          Password
                        </label>
                        <input
                          id="adm-reg-pass"
                          type="password"
                          value={regPassword}
                          onChange={(e) => setRegPassword(e.target.value)}
                          placeholder="Min. 8 characters"
                          className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-md focus:outline-none focus:ring-2 focus:ring-[#13294B]/20"
                        />
                      </div>
                      <div>
                        <label htmlFor="adm-reg-confirm" className="block text-xs font-medium text-[#374151] mb-1">
                          Confirm Password
                        </label>
                        <input
                          id="adm-reg-confirm"
                          type="password"
                          value={regConfirm}
                          onChange={(e) => setRegConfirm(e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-md focus:outline-none focus:ring-2 focus:ring-[#13294B]/20"
                        />
                      </div>
                    </div>

                    <label className="inline-flex items-center gap-2 text-xs text-[#374151] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={regAllowGoogle}
                        onChange={(e) => setRegAllowGoogle(e.target.checked)}
                        className="rounded border-[#D1D5DB] text-[#13294B]"
                      />
                      <span>Allow Google Sign-In for this administrator email</span>
                    </label>

                    {regError && <p className="text-xs text-[#B91C1C]">{regError}</p>}

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full py-2.5 px-4 text-xs font-medium text-white bg-[#13294B] rounded-md hover:bg-[#1B3A6B] disabled:opacity-60 transition-colors"
                    >
                      {submitting ? 'Creating Admin Account...' : 'Register Admin Account'}
                    </button>

                    {googleClientId && (
                      <div className="pt-2 space-y-2">
                        <div className="relative flex items-center">
                          <div className="flex-grow border-t border-[#E2E6EC]" />
                          <span className="px-3 text-[11px] uppercase tracking-wider text-[#6B7280]">
                            or register admin via Google
                          </span>
                          <div className="flex-grow border-t border-[#E2E6EC]" />
                        </div>
                        <div className="flex justify-center" ref={googleBtnRef} />
                      </div>
                    )}
                  </form>
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
