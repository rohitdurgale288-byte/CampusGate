interface GoogleAccountsId {
  initialize: (config: {
    client_id: string;
    callback: (response: { credential: string }) => void;
    auto_select?: boolean;
  }) => void;
  renderButton: (
    parent: HTMLElement,
    options: {
      theme?: 'outline' | 'filled_blue' | 'filled_black';
      size?: 'large' | 'medium' | 'small';
      text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
      shape?: 'rectangular' | 'pill';
      width?: number;
    }
  ) => void;
}

interface GoogleTokenClient {
  requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
}

interface GoogleAccountsOAuth2 {
  initTokenClient: (config: {
    client_id: string;
    scope: string;
    callback: (response: {
      access_token?: string;
      error?: string;
      error_description?: string;
    }) => void;
    error_callback?: (err: { type?: string; message?: string }) => void;
  }) => GoogleTokenClient;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: GoogleAccountsId;
        oauth2?: GoogleAccountsOAuth2;
      };
    };
  }
}

export function resolveGoogleClientId(runtimeClientId?: string): string {
  const fromRuntime = runtimeClientId?.trim() ?? '';
  if (fromRuntime) return fromRuntime;
  return (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim() ?? '';
}

let scriptPromise: Promise<void> | null = null;

export function loadGoogleIdentityScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Window unavailable'));
  }
  if (window.google?.accounts?.id && window.google?.accounts?.oauth2) {
    return Promise.resolve();
  }
  if (scriptPromise) {
    return scriptPromise;
  }

  scriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]'
    );
    if (existing) {
      if (window.google?.accounts?.id) {
        resolve();
        return;
      }
      existing.addEventListener('load', () => resolve());
      existing.addEventListener('error', () => reject(new Error('Failed to load Google Sign-In')));
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptPromise = null;
      reject(new Error('Unable to load Google Sign-In script'));
    };
    document.head.appendChild(script);
  });

  return scriptPromise;
}

export async function mountGoogleSignInButton(
  container: HTMLElement,
  clientId: string,
  onCredential: (credential: string) => void,
  buttonText: 'signin_with' | 'signup_with' | 'continue_with' = 'continue_with'
): Promise<boolean> {
  const cleanClientId = resolveGoogleClientId(clientId);
  if (!cleanClientId) return false;

  await loadGoogleIdentityScript();
  const idApi = window.google?.accounts?.id;
  if (!idApi) return false;

  container.innerHTML = '';
  idApi.initialize({
    client_id: cleanClientId,
    callback: (response) => {
      if (response.credential) {
        onCredential(response.credential);
      }
    },
  });

  const width = Math.max(240, Math.min(container.clientWidth || 340, 380));
  idApi.renderButton(container, {
    theme: 'outline',
    size: 'large',
    text: buttonText,
    shape: 'rectangular',
    width,
  });

  return true;
}

export async function openGoogleSignInPopup(clientId: string): Promise<string> {
  const cleanClientId = resolveGoogleClientId(clientId);
  if (!cleanClientId) {
    throw new Error('Google Client ID is not configured.');
  }

  await loadGoogleIdentityScript();
  const oauth2 = window.google?.accounts?.oauth2;
  if (!oauth2) {
    throw new Error('Google OAuth client failed to initialize.');
  }

  return new Promise<string>((resolve, reject) => {
    const tokenClient = oauth2.initTokenClient({
      client_id: cleanClientId,
      scope: 'openid email profile',
      callback: (resp) => {
        if (resp.error) {
          reject(new Error(resp.error_description || 'Google authorization cancelled.'));
          return;
        }
        if (!resp.access_token) {
          reject(new Error('No Google access token returned.'));
          return;
        }
        resolve(resp.access_token);
      },
      error_callback: (err) => {
        reject(new Error(err.message || 'Google sign-in popup was closed or blocked.'));
      },
    });

    tokenClient.requestAccessToken({ prompt: 'select_account' });
  });
}
