import { useEffect, useRef, useState, type ReactNode } from 'react';
import { getGoogleClientId, isSignedIn, signIn, SIGNED_OUT_EVENT } from './api';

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

function loadGoogleScript(): Promise<void> {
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

export default function AuthGate({ children }: { children: ReactNode }) {
  const [signedIn, setSignedIn] = useState(isSignedIn);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const buttonRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onSignedOut = () => setSignedIn(false);
    window.addEventListener(SIGNED_OUT_EVENT, onSignedOut);
    return () => window.removeEventListener(SIGNED_OUT_EVENT, onSignedOut);
  }, []);

  useEffect(() => {
    if (signedIn) return;
    let cancelled = false;
    setError(null);
    setReady(false);
    Promise.all([getGoogleClientId(), loadGoogleScript()]).then(([clientId]) => {
      if (cancelled) return;
      if (!window.google?.accounts.id || !buttonRef.current) {
        throw new Error('Google sign-in is unavailable.');
      }
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: async ({ credential }) => {
          setBusy(true);
          setError(null);
          try {
            await signIn(credential);
            if (!cancelled) setSignedIn(true);
          } catch (err) {
            if (!cancelled) setError(err instanceof Error ? err.message : 'Sign in failed.');
          } finally {
            if (!cancelled) setBusy(false);
          }
        },
      });
      window.google.accounts.id.renderButton(buttonRef.current, { theme: 'outline', size: 'large' });
      setReady(true);
    }).catch(err => {
      if (!cancelled) setError(err instanceof Error ? err.message : 'Google sign-in is unavailable.');
    });
    return () => { cancelled = true; };
  }, [signedIn, attempt]);

  if (signedIn) return <>{children}</>;

  return (
    <main className="login-page">
      <div className="login-layout">
        <section className="login-intro" aria-labelledby="login-intro-title">
          <div className="login-brand">
            <span className="brand-mark">
              <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M4 7 12 3l8 4-8 4-8-4ZM4 7v10l8 4 8-4V7M12 11v10" />
              </svg>
            </span>
            <span>Commerce<span className="brand-accent">.</span><small>ADMIN WORKSPACE</small></span>
          </div>
          <div className="login-intro-copy">
            <span className="login-intro-eyebrow"><span /> FRESH THINKING, EVERY DAY</span>
            <h2 id="login-intro-title">A fresher way to grow your store.</h2>
            <p>Everything you need to keep your products, orders, and customers growing together.</p>
          </div>
          <svg className="login-produce" viewBox="0 0 440 280" fill="none" aria-hidden="true">
            <circle cx="221" cy="148" r="115" fill="#ffffff" fillOpacity=".06" />
            <circle cx="221" cy="148" r="86" stroke="#C1EAD0" strokeOpacity=".2" />
            <path d="M131 170c-28-25-32-53-22-75 31 5 54 25 61 54" fill="#8CCB9F" />
            <path d="M128 111c13 11 23 25 31 43" stroke="#D3EED8" strokeWidth="3" strokeLinecap="round" />
            <path d="M285 161c12-37 34-57 67-60 8 28-4 57-31 76" fill="#70B886" />
            <path d="M333 117c-16 13-27 29-34 47" stroke="#BFE6C8" strokeWidth="3" strokeLinecap="round" />
            <path d="M208 141c-12-24-11-49 1-71 22 17 30 39 27 66" fill="#B5DF9E" />
            <path d="M220 86c1 16 2 32 0 48" stroke="#E1F2D1" strokeWidth="3" strokeLinecap="round" />
            <path d="M232 154c9-30 30-45 54-45 1 25-12 45-36 59" fill="#D9A15C" />
            <path d="M269 115c-5-13-5-22 0-30M276 115c6-11 13-17 22-20" stroke="#BFE6C8" strokeWidth="5" strokeLinecap="round" />
            <path d="M268 133l9 5M261 143l8 5" stroke="#F0C48C" strokeWidth="3" strokeLinecap="round" />
            <circle cx="185" cy="164" r="31" fill="#D97863" />
            <path d="M184 136c-5-9-5-17-2-22M184 137c6-7 13-10 21-9M184 137c-7-5-14-6-21-3" stroke="#B5DF9E" strokeWidth="5" strokeLinecap="round" />
            <path d="M126 174h190l-16 67c-2 8-9 13-17 13H159c-8 0-15-5-17-13l-16-67Z" fill="#E9D1A5" />
            <path d="M117 170c0-6 5-11 11-11h186c6 0 11 5 11 11s-5 11-11 11H128c-6 0-11-5-11-11Z" fill="#F3E2C2" />
            <path d="M165 191l7 42M193 191l3 42M221 191v42M249 191l-3 42M277 191l-7 42" stroke="#C9A97B" strokeWidth="4" strokeLinecap="round" />
            <path d="M151 213h140" stroke="#C9A97B" strokeWidth="3" strokeLinecap="round" />
            <path d="M75 132h10m-5-5v10M360 195h10m-5-5v10M315 65h8m-4-4v8" stroke="#BFE6C8" strokeOpacity=".65" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <p className="login-intro-footer">GOOD FOOD. GREAT BUSINESS.</p>
        </section>

        <section className="login-card" aria-labelledby="login-title">
          <div className="login-card-content">
            <div className="login-card-eyebrow"><span /> YOUR STORE WORKSPACE</div>
            <h1 id="login-title">Welcome back<span>.</span></h1>
            <p className="login-description">Your store is ready when you are. Sign in to pick up where you left off.</p>
            {error && <div className="alert" role="alert">{error}</div>}
            <div className="login-signin">
              <div ref={buttonRef} aria-busy={busy} className={busy ? 'google-signin-busy' : undefined} />
              {!ready && !error && <p className="login-status" role="status">Loading Google sign-in...</p>}
              {busy && <p className="login-status" role="status">Signing in...</p>}
              {!ready && error && <button className="button button-secondary" type="button" onClick={() => setAttempt(value => value + 1)}>Try again</button>}
            </div>
            <div className="login-access-note">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" /></svg>
              <p>Only approved Google accounts can access this workspace.</p>
            </div>
          </div>
          <p className="login-card-footer">COMMERCE ADMIN <span>·</span> MADE FOR YOUR EVERYDAY WORK</p>
        </section>
      </div>
    </main>
  );
}
