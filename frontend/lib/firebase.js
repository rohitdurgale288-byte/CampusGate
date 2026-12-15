import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import defaultFirebaseConfig from '../../firebase-applet-config.json';

let runtimeGoogleClientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();
const PORTAL_MODE_KEY = 'cvms_portal_mode';
const DIRECT_OAUTH_SESSION_KEY = 'cvms_google_oauth_session';

const firebaseConfig =
  import.meta.env.VITE_FIREBASE_API_KEY && import.meta.env.VITE_FIREBASE_PROJECT_ID
    ? {
        apiKey: import.meta.env.VITE_FIREBASE_API_KEY.trim(),
        authDomain: (import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '').trim(),
        projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID.trim(),
        storageBucket: (import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '').trim(),
        messagingSenderId: (import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '').trim(),
        appId: (import.meta.env.VITE_FIREBASE_APP_ID || '').trim(),
      }
    : defaultFirebaseConfig;

let firebaseAuthInstance = null;
let googleAuthProviderInstance = null;

function ensureFirebaseAuth() {
  if (!firebaseAuthInstance) {
    const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
    firebaseAuthInstance = getAuth(app);
    googleAuthProviderInstance = new GoogleAuthProvider();
    googleAuthProviderInstance.setCustomParameters({ prompt: 'select_account' });
  }
  return { auth: firebaseAuthInstance, googleAuthProvider: googleAuthProviderInstance };
}

export function getActiveGoogleClientId() {
  return runtimeGoogleClientId;
}

export function configureAuthProvider({ authMode, googleClientId }) {
  if (authMode === 'google_oauth' && googleClientId) {
    runtimeGoogleClientId = String(googleClientId).trim();
  }
}

const directAuthListeners = new Set();
let directMemorySession = null;
let gsiScriptPromise = null;

function readDirectSession() {
  if (directMemorySession && directMemorySession.expiresAt > Date.now()) {
    return directMemorySession;
  }
  try {
    const raw = window.sessionStorage.getItem(DIRECT_OAUTH_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.accessToken || parsed.expiresAt <= Date.now()) {
      window.sessionStorage.removeItem(DIRECT_OAUTH_SESSION_KEY);
      directMemorySession = null;
      return null;
    }
    directMemorySession = parsed;
    return parsed;
  } catch {
    return null;
  }
}

function writeDirectSession(sessionObj) {
  directMemorySession = sessionObj;
  try {
    if (sessionObj) {
      window.sessionStorage.setItem(DIRECT_OAUTH_SESSION_KEY, JSON.stringify(sessionObj));
    } else {
      window.sessionStorage.removeItem(DIRECT_OAUTH_SESSION_KEY);
    }
  } catch {
    // Ignore storage restriction
  }
  for (const listener of directAuthListeners) {
    listener(sessionObj ? sessionObj.user : null);
  }
}

function loadGoogleGsiScript() {
  if (window.google?.accounts?.oauth2) {
    return Promise.resolve();
  }
  if (gsiScriptPromise) {
    return gsiScriptPromise;
  }
  gsiScriptPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector('script[data-campusgate-gsi="true"]');
    if (existing) {
      existing.addEventListener('load', () => resolve());
      existing.addEventListener('error', () =>
        reject(new Error('Failed to load Google Sign-In script.'))
      );
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.dataset.campusgateGsi = 'true';
    script.onload = () => resolve();
    script.onerror = () => {
      gsiScriptPromise = null;
      reject(new Error('Failed to load Google Sign-In script.'));
    };
    document.head.appendChild(script);
  });
  return gsiScriptPromise;
}

export function getPortalMode() {
  try {
    return window.sessionStorage.getItem(PORTAL_MODE_KEY) || '';
  } catch {
    return '';
  }
}

export function setPortalMode(mode) {
  try {
    if (mode) {
      window.sessionStorage.setItem(PORTAL_MODE_KEY, mode);
    } else {
      window.sessionStorage.removeItem(PORTAL_MODE_KEY);
    }
  } catch {
    // Ignore storage restriction
  }
}

export const signInWithGoogle = async () => {
  const clientId = getActiveGoogleClientId();
  if (!clientId) {
    const { auth, googleAuthProvider } = ensureFirebaseAuth();
    return signInWithPopup(auth, googleAuthProvider);
  }

  await loadGoogleGsiScript();
  if (!window.google?.accounts?.oauth2) {
    throw new Error('Google Sign-In client could not be initialized.');
  }

  return new Promise((resolve, reject) => {
    const tokenClient = window.google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: 'openid email profile',
      callback: async (tokenResponse) => {
        if (!tokenResponse || tokenResponse.error || !tokenResponse.access_token) {
          reject(
            new Error(
              tokenResponse?.error_description ||
                tokenResponse?.error ||
                'Google sign-in was cancelled.'
            )
          );
          return;
        }
        try {
          const profileRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
            headers: { Authorization: `Bearer ${tokenResponse.access_token}` },
          });
          if (!profileRes.ok) {
            throw new Error('Unable to read Google profile.');
          }
          const profile = await profileRes.json();
          const expiresInSec = Number(tokenResponse.expires_in) || 3500;
          const sessionObj = {
            accessToken: tokenResponse.access_token,
            expiresAt: Date.now() + Math.max(60, expiresInSec - 60) * 1000,
            user: {
              uid: String(profile.sub || profile.email),
              email: String(profile.email || ''),
              displayName: String(profile.name || profile.email || 'Campus User'),
            },
          };
          writeDirectSession(sessionObj);
          resolve({ user: sessionObj.user });
        } catch (err) {
          reject(err instanceof Error ? err : new Error('Google profile lookup failed.'));
        }
      },
      error_callback: (err) => {
        reject(new Error(err?.message || 'Google sign-in popup was blocked or closed.'));
      },
    });

    tokenClient.requestAccessToken({ prompt: 'select_account' });
  });
};

export const logOut = async () => {
  setPortalMode('');
  if (!getActiveGoogleClientId()) {
    const { auth } = ensureFirebaseAuth();
    await signOut(auth);
    return;
  }
  const current = readDirectSession();
  if (current?.accessToken && window.google?.accounts?.oauth2?.revoke) {
    try {
      window.google.accounts.oauth2.revoke(current.accessToken, () => {});
    } catch {
      // Ignore revoke failure
    }
  }
  writeDirectSession(null);
};

export const subscribeToAuth = (callback) => {
  if (!getActiveGoogleClientId()) {
    const { auth } = ensureFirebaseAuth();
    return onAuthStateChanged(auth, callback);
  }
  directAuthListeners.add(callback);
  queueMicrotask(() => {
    const current = readDirectSession();
    callback(current ? current.user : null);
  });
  return () => {
    directAuthListeners.delete(callback);
  };
};

export async function authFetch(input, init = {}, allowAnonymous = false) {
  const headers = new Headers(init.headers);
  const portalMode = getPortalMode();

  if (portalMode) {
    headers.set('X-Portal-Mode', portalMode);
  }

  if (!getActiveGoogleClientId()) {
    const directFallback = readDirectSession();
    if (directFallback?.accessToken) {
      headers.set('Authorization', `Bearer ${directFallback.accessToken}`);
    } else {
      const { auth } = ensureFirebaseAuth();
      await auth.authStateReady();
      const user = auth.currentUser;
      if (user) {
        const token = await user.getIdToken();
        headers.set('Authorization', `Bearer ${token}`);
      } else if (!allowAnonymous) {
        throw new Error('Authentication required. Please sign in with Google.');
      }
    }
  } else {
    const sessionObj = readDirectSession();
    if (sessionObj?.accessToken) {
      headers.set('Authorization', `Bearer ${sessionObj.accessToken}`);
    } else if (!allowAnonymous) {
      throw new Error('Authentication required. Please sign in with Google.');
    }
  }

  if (typeof init.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  return fetch(input, { ...init, headers });
}
