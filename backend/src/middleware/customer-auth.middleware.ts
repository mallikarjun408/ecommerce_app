import { getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { NextFunction, Request, Response } from 'express';

export async function requireCustomer(req: Request, res: Response, next: NextFunction) {
  const projectId = process.env.FIREBASE_PROJECT_ID?.trim();
  if (!projectId) {
    return res.status(503).json({ success: false, message: 'Customer sign-in is not configured.' });
  }
  const match = /^Bearer ([^\s]+)$/.exec(req.get('Authorization') ?? '');
  if (!match) return res.status(401).json({ success: false, message: 'Please sign in.' });
  try {
    const app = getApps().find(item => item.name === 'customer-auth')
      ?? initializeApp({ projectId }, 'customer-auth');
    const identity = await getAuth(app).verifyIdToken(match[1]);
    const provider = identity.firebase?.sign_in_provider;
    if ((provider !== 'google.com' || !identity.email_verified)
      && (provider !== 'phone' || !identity.phone_number)) {
      return res.status(403).json({ success: false, message: 'Use a verified Google or phone account.' });
    }
    res.locals.customer = { uid: identity.uid, email: identity.email, phone: identity.phone_number };
    return next();
  } catch (error) {
    const code = typeof error === 'object' && error && 'code' in error ? String(error.code) : '';
    if (['auth/argument-error', 'auth/id-token-expired', 'auth/invalid-id-token'].includes(code)) {
      return res.status(401).json({ success: false, message: 'Your session is invalid or expired. Please sign in again.' });
    }
    console.error('[customer-auth] Token verification failed:', code || 'unknown error');
    return res.status(503).json({ success: false, message: 'Customer sign-in is temporarily unavailable.' });
  }
}
