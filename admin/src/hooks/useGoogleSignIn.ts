import { useEffect, useRef, useState } from 'react';
import { authService } from '../api';
import { loadGoogleScript, renderGoogleButton } from '../services/googleIdentity';

export function useGoogleSignIn(onSignedIn: () => void) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const buttonRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    setReady(false);

    async function signIn(credential: string) {
      setBusy(true);
      setError(null);
      try {
        await authService.signIn(credential);
        if (!cancelled) onSignedIn();
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Sign in failed.');
      } finally {
        if (!cancelled) setBusy(false);
      }
    }

    Promise.all([authService.getGoogleClientId(), loadGoogleScript()]).then(([clientId]) => {
      if (cancelled) return;
      renderGoogleButton(buttonRef.current, clientId, signIn);
      setReady(true);
    }).catch(err => {
      if (!cancelled) setError(err instanceof Error ? err.message : 'Google sign-in is unavailable.');
    });
    return () => { cancelled = true; };
  }, [attempt, onSignedIn]);

  return { buttonRef, ready, busy, error, retry: () => setAttempt(value => value + 1) };
}
