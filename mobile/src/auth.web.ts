/// <reference types="vite/client" />
import { getApps, initializeApp } from 'firebase/app';
import {
  getAuth, GoogleAuthProvider, onAuthStateChanged, RecaptchaVerifier,
  signInWithPhoneNumber, signInWithPopup, signOut, type ConfirmationResult,
} from 'firebase/auth';
import type { CustomerUser } from './auth';

let verifier: RecaptchaVerifier | undefined;
let confirmation: ConfirmationResult | undefined;

function auth() {
  const config = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
  };
  if (Object.values(config).some(value => !value)) {
    throw new Error('Customer sign-in is not configured. Set the Firebase web configuration and restart or rebuild the app.');
  }
  const app = getApps().find(item => item.name === 'customer') ?? initializeApp(config, 'customer');
  const instance = getAuth(app);
  if (import.meta.env.DEV && import.meta.env.VITE_FIREBASE_USE_TEST_NUMBERS === 'true') {
    instance.settings.appVerificationDisabledForTesting = true;
  }
  return instance;
}

export function observeCustomer(next: (user: CustomerUser | null) => void, error: (message: string) => void): () => void {
  try {
    return onAuthStateChanged(auth(), next, () => error('Could not restore your sign-in session.'));
  } catch (cause) {
    error(cause instanceof Error ? cause.message : 'Customer sign-in is unavailable.');
    return () => {};
  }
}

export async function signInWithGoogle() {
  await signInWithPopup(auth(), new GoogleAuthProvider());
}

export async function sendPhoneCode(phone: string) {
  const instance = auth();
  clearPhoneVerifier();
  verifier = new RecaptchaVerifier(instance, 'recaptcha-container', { size: 'invisible' });
  try {
    confirmation = await signInWithPhoneNumber(instance, phone, verifier);
  } catch (error) {
    clearPhoneVerifier();
    throw error;
  }
}

export async function confirmPhoneCode(code: string) {
  if (!confirmation) throw new Error('Request a verification code first.');
  await confirmation.confirm(code);
  clearPhoneVerifier();
}

export function clearPhoneVerifier() {
  verifier?.clear();
  verifier = undefined;
  confirmation = undefined;
}

export async function signOutCustomer() {
  await signOut(auth());
}
