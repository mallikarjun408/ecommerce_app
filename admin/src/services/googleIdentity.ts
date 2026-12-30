declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: { client_id: string; callback: (response: { credential: string }) => void }) => void;
          renderButton: (element: HTMLElement, options: { theme: string; size: string }) => void;
        };
      };
    };
  }
}

let googleScript: Promise<void> | null = null;

export function loadGoogleScript(): Promise<void> {
  if (window.google?.accounts.id) return Promise.resolve();
  if (!googleScript) {
    googleScript = new Promise<void>((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => {
        script.remove();
        reject(new Error('Could not load Google sign-in. Check your connection and try again.'));
      };
      document.head.appendChild(script);
    }).catch(error => {
      googleScript = null;
      throw error;
    });
  }
  return googleScript;
}

export function renderGoogleButton(element: HTMLElement | null, clientId: string, onCredential: (credential: string) => void) {
  if (!window.google?.accounts.id || !element) throw new Error('Google sign-in is unavailable.');
  window.google.accounts.id.initialize({ client_id: clientId, callback: ({ credential }) => onCredential(credential) });
  window.google.accounts.id.renderButton(element, { theme: 'outline', size: 'large' });
}
