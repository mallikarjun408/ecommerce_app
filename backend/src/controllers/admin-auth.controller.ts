import type { Request, Response } from 'express';
import type { AdminAuthConfig } from '../domain/admin-session';
import { requireAdminConfig } from '../middleware/admin-auth.middleware';
import type { AdminAuthService } from '../services/admin-auth.service';

export function createAdminAuthController(auth: AdminAuthService, getConfig: () => AdminAuthConfig | null) {
  return {
    googleConfig(_req: Request, res: Response) {
      const config = requireAdminConfig(getConfig, res);
      if (config) res.json({ success: true, data: { clientId: config.clientId } });
    },

    async login(req: Request, res: Response) {
      const config = requireAdminConfig(getConfig, res);
      if (!config) return;
      if (typeof req.body?.credential !== 'string' || !req.body.credential) {
        res.status(400).json({ success: false, message: 'Google credential is required.' });
        return;
      }
      try {
        const token = await auth.signIn(req.body.credential, config);
        if (!token) {
          res.status(403).json({ success: false, message: 'This Google account is not authorized.' });
          return;
        }
        res.json({ success: true, data: { token } });
      } catch (error) {
        console.error('Google sign-in verification failed:', error instanceof Error ? error.name : 'Unknown error');
        res.status(401).json({ success: false, message: 'Unable to verify Google sign-in. Please try again.' });
      }
    },
  };
}
