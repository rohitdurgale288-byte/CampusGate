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

export function isGoogleScriptReady(): boolean {
  return Boolean(typeof window !== 'undefined' && window.google?.accounts?.oauth2);
}

export function loadGoogleIdentityScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Window unavailable'));
  }
  if (window.google?.accounts?.oauth2) {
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
      if (window.google?.accounts?.oauth2) {
        resolve();
        return;
      }
      existing.addEventListener('load', () => resolve());
      existing.addEventListener('error', () => {
        scriptPromise = null;
        reject(new Error('Google Sign-In script failed to load. Check ad-blocker or network settings.'));
      });
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptPromise = null;
      reject(new Error('Google Sign-In script was blocked or failed to load.'));
    };
    document.head.appendChild(script);
  });

  return scriptPromise;
}

export function openGoogleSignInPopupSync(
  clientId: string,
  onSuccess: (accessToken: string) => void,
  onError: (message: string) => void
): void {
  const cleanClientId = resolveGoogleClientId(clientId);
  if (!cleanClientId) {
    onError('Google Client ID is not configured.');
    return;
  }

  const launch = () => {
    const oauth2 = window.google?.accounts?.oauth2;
    if (!oauth2) {
      onError('Google Sign-In service did not initialize. Disable strict script blockers and retry.');
      return;
    }

    try {
      const tokenClient = oauth2.initTokenClient({
        client_id: cleanClientId,
        scope: 'openid email profile',
        callback: (resp) => {
          if (resp.error) {
            onError(
              resp.error_description ||
                `Google sign-in failed (${resp.error}). Verify ${window.location.origin} is added to Authorized JavaScript origins in Google Cloud Console.`
            );
            return;
          }
          if (!resp.access_token) {
            onError('Google did not return an access token.');
            return;
          }
          onSuccess(resp.access_token);
        },
        error_callback: (err) => {
          const reason = err?.type === 'popup_blocked'
            ? 'Sign-in popup was blocked by your browser. Allow popups for this site and click again.'
            : err?.type === 'popup_closed'
            ? 'Google sign-in window was closed before completing authentication.'
            : err?.message ||
              `Google sign-in popup could not complete. Ensure ${window.location.origin} is listed under Authorized JavaScript origins.`;
          onError(reason);
        },
      });

      tokenClient.requestAccessToken({ prompt: 'select_account' });
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to open Google Sign-In popup.');
    }
  };

  if (window.google?.accounts?.oauth2) {
    launch();
  } else {
    void loadGoogleIdentityScript()
      .then(launch)
      .catch((err) => {
        onError(err instanceof Error ? err.message : 'Unable to load Google Sign-In.');
      });
  }
}
