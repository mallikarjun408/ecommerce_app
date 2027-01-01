import type { NextFunction, Request, Response } from 'express';
import type { CustomerTokenVerifier } from '../services/ports';

export function createRequireCustomer(getProjectId: () => string | undefined, verifyToken: CustomerTokenVerifier) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const projectId = getProjectId();
    if (!projectId) {
      return res.status(503).json({ success: false, message: 'Customer sign-in is not configured.' });
    }
    const match = /^Bearer ([^\s]+)$/.exec(req.get('Authorization') ?? '');
    if (!match) return res.status(401).json({ success: false, message: 'Please sign in.' });
    try {
      const identity = await verifyToken(match[1], projectId);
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
  };
}
