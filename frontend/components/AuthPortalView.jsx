import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Loader2,
  QrCode,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { InteractiveHoverButton } from '@/registry/magicui/interactive-hover-button';
import { apiClient } from '../api/client.js';
import { signInWithGoogle } from '../lib/firebase.js';

const STAFF_ROLES = [
  'Front Desk Reception',
  'Campus Security',
  'Facilities Manager',
  'System Administrator',
];

const WORKFLOW_NODES = [
  {
    id: 'auth',
    step: '01',
    title: 'Google Identity',
    subtitle: 'OAuth 2.0 verified',
    Icon: UserCheck,
    accent: 'text-[#38BDF8] bg-sky-500/10 border-sky-500/25',
  },
  {
    id: 'screen',
    step: '02',
    title: 'Host & Watchlist',
    subtitle: 'Automated clearance',
    Icon: ShieldCheck,
    accent: 'text-[#A78BFA] bg-violet-500/10 border-violet-500/25',
  },
  {
    id: 'pass',
    step: '03',
    title: 'QR Gate Credential',
    subtitle: 'Live scan & 4×6 PDF',
    Icon: QrCode,
    accent: 'text-[#4ADE80] bg-emerald-500/10 border-emerald-500/25',
  },
];

export function AuthPortalView({ hasAdmins, onAuthComplete }) {
  const [mode, setMode] = useState('visitor');
  const [showAdminRegister, setShowAdminRegister] = useState(false);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [regRole, setRegRole] = useState(
    hasAdmins ? 'Front Desk Reception' : 'System Administrator'
  );
  const [regGate, setRegGate] = useState('Main Campus Gate');

  useEffect(() => {
    setError(null);
    if (mode !== 'admin_login') {
      setShowAdminRegister(false);
    }
  }, [mode]);

  const handleGoogleAuth = async (isAdminRegisterFlow) => {
    setError(null);
    setSubmitting(true);
    try {
      await signInWithGoogle();
      const targetMode = mode === 'visitor' ? 'visitor' : 'admin';
      const { session } = await apiClient.createGoogleSession({
        mode: targetMode,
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
      const msg =
        err instanceof Error
          ? err.message
          : 'Google sign-in failed. Please allow popups and try again.';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen framer-canvas flex flex-col text-[#F4F4F5]">
      <header className="h-14 bg-[#070709]/80 backdrop-blur-xl border-b border-white/[0.08] px-6 flex items-center justify-between gap-8 sticky top-0 z-30">
        <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
          <div className="w-7 h-7 rounded-lg bg-[#0099FF] text-white flex items-center justify-center shrink-0 shadow-[0_0_16px_rgba(0,153,255,0.45)]">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
          </div>
          <span className="font-semibold text-sm text-white tracking-tight">
            CampusGate
          </span>
        </div>

        <nav className="flex items-center gap-5 text-xs font-medium text-[#A1A1AA]">
          <button
            type="button"
            onClick={() => setMode('visitor')}
            className={`whitespace-nowrap shrink-0 transition-colors ${
              mode === 'visitor'
                ? 'text-white underline decoration-[#0099FF] decoration-2 underline-offset-8'
                : 'hover:text-white'
            }`}
          >
            Visitor Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode('admin_login')}
            className={`whitespace-nowrap shrink-0 transition-colors ${
              mode === 'admin_login'
                ? 'text-white underline decoration-[#0099FF] decoration-2 underline-offset-8'
                : 'hover:text-white'
            }`}
          >
            Admin Sign In
          </button>
        </nav>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5 space-y-6 pt-2"
          >
            <div className="space-y-3">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0099FF]/10 border border-[#0099FF]/25 text-[11px] font-medium text-[#38BDF8]">
                <Sparkles className="w-3 h-3" aria-hidden="true" />
                <span>Automated Campus Access Workflow</span>
              </div>
              <h1 className="text-3xl font-semibold text-white tracking-tight leading-tight">
                Google-verified campus access and administration
              </h1>
              <p className="text-sm text-[#A1A1AA] leading-relaxed">
                Visitors sign in with Google to submit visit requests and download approved QR
                passes. Administrative access is restricted to authorized campus staff accounts.
              </p>
            </div>

            {/* Animated Framer Workflows Node Pipeline */}
            <div className="framer-surface rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between text-[11px] text-[#71717A]">
                <span className="font-mono uppercase tracking-wider">Live Security Flow</span>
                <span className="inline-flex items-center gap-1 text-[#4ADE80]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#4ADE80] animate-pulse" />
                  <span>Supabase Synced</span>
                </span>
              </div>

              <div className="space-y-2">
                {WORKFLOW_NODES.map((node, idx) => {
                  const Icon = node.Icon;
                  return (
                    <div key={node.id}>
                      <motion.div
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.25, delay: 0.08 * idx }}
                        whileHover={{ x: 3 }}
                        className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg bg-[#111218] border border-white/[0.08]"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className={`w-7 h-7 rounded-md border flex items-center justify-center shrink-0 ${node.accent}`}>
                            <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-medium text-white truncate">{node.title}</div>
                            <div className="text-[11px] text-[#71717A] truncate">{node.subtitle}</div>
                          </div>
                        </div>
                        <span className="font-mono text-[10px] text-[#71717A] shrink-0">
                          {node.step}
                        </span>
                      </motion.div>
                      {idx < WORKFLOW_NODES.length - 1 && (
                        <div className="ml-6 my-0.5 h-3 w-[2px] workflow-beam-line rounded-full" aria-hidden="true" />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-white/[0.08] pt-4 space-y-2.5 text-xs text-[#A1A1AA]">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#0099FF] shrink-0" aria-hidden="true" />
                <span>Self-service visitor passes &amp; instant QR gate verification</span>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.34, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 framer-surface rounded-xl overflow-hidden shadow-[0_24px_64px_rgba(0,0,0,0.65)]"
          >
            <div className="px-5 pt-4 pb-0 border-b border-white/[0.08] flex items-center gap-2 bg-[#070709]/60">
              <button
                type="button"
                onClick={() => setMode('visitor')}
                className={`px-3 py-2.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  mode === 'visitor'
                    ? 'border-[#0099FF] text-white'
                    : 'border-transparent text-[#71717A] hover:text-white'
                }`}
              >
                Visitor Sign In
              </button>
              <button
                type="button"
                onClick={() => setMode('admin_login')}
                className={`px-3 py-2.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  mode === 'admin_login'
                    ? 'border-[#0099FF] text-white'
                    : 'border-transparent text-[#71717A] hover:text-white'
                }`}
              >
                Admin Sign In
              </button>
            </div>

            <div className="p-6">
              {error && (
                <div
                  role="alert"
                  className="mb-4 p-3 text-xs text-[#FCA5A5] bg-rose-500/10 border border-rose-500/30 rounded-lg"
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
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  className="space-y-5"
                >
                  {mode === 'visitor' ? (
                    <div className="space-y-1">
                      <h2 className="text-sm font-semibold text-white">
                        Visitor Access with Google
                      </h2>
                      <p className="text-xs text-[#A1A1AA]">
                        Sign in with your Google account to submit a campus visit request and access
                        approved passes.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <h2 className="text-sm font-semibold text-white">
                        Administrator Console Sign In
                      </h2>
                      <p className="text-xs text-[#A1A1AA]">
                        Sign in using your authorized campus administrator Google account to manage
                        gates, QR verification, approvals, and visitor logs.
                      </p>
                    </div>
                  )}

                  {!(mode === 'admin_login' && showAdminRegister) && (
                    <InteractiveHoverButton
                      disabled={submitting}
                      onClick={() => void handleGoogleAuth(false)}
                      className="w-full"
                      icon={
                        submitting ? (
                          <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                        ) : (
                          <span className="w-5 h-5 rounded-sm bg-white flex items-center justify-center shrink-0">
                            <GoogleGlyph />
                          </span>
                        )
                      }
                    >
                      {submitting
                        ? 'Authenticating with Google...'
                        : mode === 'admin_login'
                        ? 'Sign in with Google (Admin)'
                        : 'Continue with Google'}
                    </InteractiveHoverButton>
                  )}

                  {mode === 'admin_login' && (
                    <div className="pt-3 border-t border-white/[0.08]">
                      <button
                        type="button"
                        onClick={() => {
                          setError(null);
                          setShowAdminRegister((prev) => !prev);
                        }}
                        aria-expanded={showAdminRegister}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A1A1AA] hover:text-white transition-colors"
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
                            <p className="text-xs text-[#A1A1AA]">
                              Exclusive administrator registration for authorized owner{' '}
                              <span className="font-mono text-white">rohitdurgale288@gmail.com</span>.
                            </p>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                              <div>
                                <label
                                  htmlFor="adm-reg-role"
                                  className="block text-xs font-medium text-[#D4D4D8] mb-1"
                                >
                                  Staff Role
                                </label>
                                <select
                                  id="adm-reg-role"
                                  value={hasAdmins ? regRole : 'System Administrator'}
                                  disabled={!hasAdmins}
                                  onChange={(e) => setRegRole(e.target.value)}
                                  className="w-full px-3 py-2 text-sm text-white border border-white/15 rounded-lg bg-[#111218] disabled:opacity-60"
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
                                  className="block text-xs font-medium text-[#D4D4D8] mb-1"
                                >
                                  Assigned Gate or Desk
                                </label>
                                <input
                                  id="adm-reg-gate"
                                  type="text"
                                  value={regGate}
                                  onChange={(e) => setRegGate(e.target.value)}
                                  placeholder="Main Campus Gate"
                                  className="w-full px-3 py-2 text-sm text-white bg-[#111218] border border-white/15 rounded-lg placeholder:text-[#71717A]"
                                />
                              </div>
                            </div>

                            <InteractiveHoverButton
                              disabled={submitting}
                              onClick={() => void handleGoogleAuth(true)}
                              className="w-full"
                              icon={
                                submitting ? (
                                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                                ) : (
                                  <span className="w-5 h-5 rounded-sm bg-white flex items-center justify-center shrink-0">
                                    <GoogleGlyph />
                                  </span>
                                )
                              }
                            >
                              {submitting
                                ? 'Registering with Google...'
                                : 'Register Admin with Google'}
                            </InteractiveHoverButton>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.div>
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
