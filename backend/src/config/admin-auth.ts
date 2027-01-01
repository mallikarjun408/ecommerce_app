import type { AdminAuthConfig } from '../domain/admin-session';

export function getAdminAuthConfig(): AdminAuthConfig | null {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const secret = process.env.ADMIN_SESSION_SECRET;
  const emails = (process.env.ADMIN_GOOGLE_EMAILS ?? '')
    .split(',').map(email => email.trim().toLowerCase()).filter(Boolean);
  if (!clientId || !secret || !/^[a-f0-9]{64}$/i.test(secret) || emails.length === 0) return null;
  return { clientId, secret, emails };
}
