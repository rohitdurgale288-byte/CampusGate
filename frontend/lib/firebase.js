import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleAuthProvider = new GoogleAuthProvider();
googleAuthProvider.setCustomParameters({ prompt: 'select_account' });

const PORTAL_MODE_KEY = 'cvms_portal_mode';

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

export const signInWithGoogle = () => signInWithPopup(auth, googleAuthProvider);

export const logOut = async () => {
  setPortalMode('');
  await signOut(auth);
};

export const subscribeToAuth = (callback) => onAuthStateChanged(auth, callback);

export async function authFetch(input, init = {}, allowAnonymous = false) {
  await auth.authStateReady();
  const user = auth.currentUser;
  const headers = new Headers(init.headers);
  const portalMode = getPortalMode();

  if (portalMode) {
    headers.set('X-Portal-Mode', portalMode);
  }

  if (user) {
    const token = await user.getIdToken();
    headers.set('Authorization', `Bearer ${token}`);
  } else if (!allowAnonymous) {
    throw new Error('Authentication required. Please sign in with Google.');
  }

  if (typeof init.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  return fetch(input, { ...init, headers });
}
