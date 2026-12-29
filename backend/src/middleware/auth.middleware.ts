import { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { createAdminSession, getAdminAuthConfig, validAdminSession } from '../config/admin-auth';
import { verifyGoogleIdentity } from '../config/google-identity';

const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const MAX_LOGIN_ATTEMPTS = 10;

let indexPromise: Promise<string> | null = null;

function adminConfig(res: Response) {
  const config = getAdminAuthConfig();
  if (!config) {
    res.status(503).json({ success: false, message: 'Admin authentication is not configured on the server.' });
    return null;
  }
  return config;
}

export function googleConfig(req: Request, res: Response) {
  const config = adminConfig(res);
  if (config) res.json({ success: true, data: { clientId: config.clientId } });
}

export async function limitLogin(req: Request, res: Response, next: NextFunction) {
  try {
    const db = mongoose.connection.db;
    if (!db) throw new Error('MongoDB is not connected');
    const attempts = db.collection<{ _id: string; count: number; expiresAt: Date }>('admin_login_attempts');
    indexPromise ??= attempts.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }).catch((error) => {
      indexPromise = null;
      throw error;
    });
    await indexPromise;

    const windowEnd = (Math.floor(Date.now() / LOGIN_WINDOW_MS) + 1) * LOGIN_WINDOW_MS;
    const result = await attempts.findOneAndUpdate(
      { _id: String(windowEnd) },
      { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date(windowEnd) } },
      { upsert: true, returnDocument: 'after' },
    );
    if (!result) throw new Error('Could not record admin login attempt');
    if (result.count > MAX_LOGIN_ATTEMPTS) {
      res.setHeader('Retry-After', String(Math.ceil((windowEnd - Date.now()) / 1000)));
      res.status(429).json({ success: false, message: 'Too many sign-in attempts. Try again later.' });
      return;
    }
    next();
  } catch (error) {
    console.error('Failed to check admin login limit:', error);
    res.status(503).json({ success: false, message: 'Sign-in is temporarily unavailable.' });
  }
}

export async function login(req: Request, res: Response) {
  const config = adminConfig(res);
  if (!config) return;
  if (typeof req.body?.credential !== 'string' || !req.body.credential) {
    res.status(400).json({ success: false, message: 'Google credential is required.' });
    return;
  }
  try {
    const email = await verifyGoogleIdentity(req.body.credential, config.clientId);
    if (!email || !config.emails.includes(email)) {
      res.status(403).json({ success: false, message: 'This Google account is not authorized.' });
      return;
    }
    res.json({ success: true, data: { token: createAdminSession(email, config) } });
  } catch (error) {
    console.error('Google sign-in verification failed:', error instanceof Error ? error.name : 'Unknown error');
    res.status(401).json({ success: false, message: 'Unable to verify Google sign-in. Please try again.' });
  }
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const config = adminConfig(res);
  if (!config) return;
  if (!validAdminSession(req.headers.authorization, config)) {
    res.status(401).json({ success: false, message: 'Please sign in.' });
    return;
  }
  next();
}
