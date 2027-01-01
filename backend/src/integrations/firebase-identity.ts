import { getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import type { CustomerTokenVerifier } from '../services/ports';

export const verifyFirebaseToken: CustomerTokenVerifier = (token, projectId) => {
  const app = getApps().find(item => item.name === 'customer-auth')
    ?? initializeApp({ projectId }, 'customer-auth');
  return getAuth(app).verifyIdToken(token);
};
