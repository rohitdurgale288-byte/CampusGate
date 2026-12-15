import crypto from 'crypto';
import { initializeApp, getApps, getApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import firebaseConfig from '../firebase-applet-config.json' with { type: 'json' };

const firebaseProjectId =
  (process.env.FIREBASE_PROJECT_ID || '').trim() || firebaseConfig.projectId;

const adminApp = getApps().length
  ? getApp()
  : initializeApp({
      projectId: firebaseProjectId,
    });

export const adminAuth = getAuth(adminApp);

const customGoogleClientId = (process.env.GOOGLE_CLIENT_ID || '').trim();
export const HAS_CUSTOM_GOOGLE_CLIENT_ID = Boolean(customGoogleClientId);
export const FIREBASE_OAUTH_CLIENT_ID =
  customGoogleClientId || firebaseConfig.oAuthClientId || '';

const verifiedTokenCache = new Map();

async function verifyDirectGoogleAccessToken(token) {
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const cached = verifiedTokenCache.get(tokenHash);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.user;
  }

  const infoRes = await fetch(
    `https://www.googleapis.com/oauth2/v3/tokeninfo?access_token=${encodeURIComponent(token)}`
  );
  if (!infoRes.ok) {
    throw new Error('Google access token validation failed.');
  }
  const tokenInfo = await infoRes.json();
  const audience = String(tokenInfo.aud || tokenInfo.azp || '').trim();
  if (!customGoogleClientId || audience !== customGoogleClientId) {
    throw new Error('Google OAuth token audience mismatch.');
  }
  const emailVerified =
    tokenInfo.email_verified === true || tokenInfo.email_verified === 'true';
  if (!emailVerified || !tokenInfo.email) {
    throw new Error('Verified Google email address is required.');
  }

  let displayName = '';
  try {
    const profileRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (profileRes.ok) {
      const profile = await profileRes.json();
      displayName = String(profile.name || '').trim();
    }
  } catch {
    // Fall back to email local-part if profile lookup fails
  }

  const user = {
    uid: String(tokenInfo.sub || tokenInfo.email),
    email: String(tokenInfo.email).trim().toLowerCase(),
    name: displayName || String(tokenInfo.email).split('@')[0],
  };

  const expSeconds = Number(tokenInfo.expires_in) || 60;
  const cacheTtlMs = Math.min(expSeconds * 1000, 60 * 1000);
  verifiedTokenCache.set(tokenHash, {
    user,
    expiresAt: Date.now() + cacheTtlMs,
  });

  if (verifiedTokenCache.size > 500) {
    const oldestKey = verifiedTokenCache.keys().next().value;
    if (oldestKey) verifiedTokenCache.delete(oldestKey);
  }

  return user;
}

export async function verifyBearerToken(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    return null;
  }

  if (customGoogleClientId && token.split('.').length !== 3) {
    return verifyDirectGoogleAccessToken(token);
  }

  try {
    return await adminAuth.verifyIdToken(token);
  } catch (firebaseErr) {
    if (customGoogleClientId) {
      return verifyDirectGoogleAccessToken(token);
    }
    throw firebaseErr;
  }
}

export async function requireFirebaseAuth(req, res, next) {
  try {
    const decoded = await verifyBearerToken(req);
    if (!decoded) {
      res.status(401).json({ error: 'Authentication required. Please sign in with Google.' });
      return;
    }
    req.user = decoded;
    next();
  } catch (error) {
    console.error('Error verifying Google auth token:', error);
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
  }
}
