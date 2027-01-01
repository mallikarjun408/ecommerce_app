import type { NextFunction, Request, Response } from 'express';
import { validAdminSession, type AdminAuthConfig } from '../domain/admin-session';

export function requireAdminConfig(getConfig: () => AdminAuthConfig | null, res: Response) {
  const config = getConfig();
  if (!config) res.status(503).json({ success: false, message: 'Admin authentication is not configured on the server.' });
  return config;
}

export function createRequireAdmin(getConfig: () => AdminAuthConfig | null) {
  return (req: Request, res: Response, next: NextFunction) => {
    const config = requireAdminConfig(getConfig, res);
    if (!config) return;
    if (!validAdminSession(req.headers.authorization, config)) {
      res.status(401).json({ success: false, message: 'Please sign in.' });
      return;
    }
    next();
  };
}
