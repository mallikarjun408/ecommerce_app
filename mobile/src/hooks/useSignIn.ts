import { useEffect, useState } from 'react';
import type { CountryCode } from 'libphonenumber-js';
import { clearPhoneVerifier, confirmPhoneCode, sendPhoneCode, signInWithGoogle } from '../auth';
import { internationalPhoneNumber } from '../phone';

export function useSignIn() {
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState<CountryCode>('US');
  const [code, setCode] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => () => clearPhoneVerifier(), []);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try { await action(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Sign-in failed. Please try again.'); }
    finally { setBusy(false); }
  }

  function submitPhone() {
    void run(async () => {
      if (codeSent) await confirmPhoneCode(code.trim());
      else {
        await sendPhoneCode(internationalPhoneNumber(phone, country));
        setCodeSent(true);
      }
    });
  }

  function useDifferentNumber() {
    clearPhoneVerifier();
    setCodeSent(false);
    setCode('');
    setError(null);
  }

  return {
    phone, setPhone, country, setCountry, code, setCode, codeSent, busy, error,
    signInWithGoogle: () => void run(signInWithGoogle),
    submitPhone,
    useDifferentNumber,
  };
}
