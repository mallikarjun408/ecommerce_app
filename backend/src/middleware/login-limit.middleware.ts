import type { NextFunction, Request, Response } from 'express';
import type { LoginAttemptStore } from '../services/ports';

const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const MAX_LOGIN_ATTEMPTS = 10;

export function createLoginLimiter(attempts: LoginAttemptStore) {
  return async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const windowEnd = (Math.floor(Date.now() / LOGIN_WINDOW_MS) + 1) * LOGIN_WINDOW_MS;
      if (await attempts.record(windowEnd) > MAX_LOGIN_ATTEMPTS) {
        res.setHeader('Retry-After', String(Math.ceil((windowEnd - Date.now()) / 1000)));
        res.status(429).json({ success: false, message: 'Too many sign-in attempts. Try again later.' });
        return;
      }
      next();
    } catch (error) {
      console.error('Failed to check admin login limit:', error);
      res.status(503).json({ success: false, message: 'Sign-in is temporarily unavailable.' });
    }
  };
}
