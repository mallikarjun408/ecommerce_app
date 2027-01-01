import { createAdminSession, type AdminAuthConfig } from '../domain/admin-session';
import type { IdentityVerifier } from './ports';

export class AdminAuthService {
  constructor(private readonly verifyIdentity: IdentityVerifier) {}

  /** Returns a session token, or null when the Google account is not allowed. */
  async signIn(credential: string, config: AdminAuthConfig) {
    const email = await this.verifyIdentity(credential, config.clientId);
    if (!email || !config.emails.includes(email)) return null;
    return createAdminSession(email, config);
  }
}
