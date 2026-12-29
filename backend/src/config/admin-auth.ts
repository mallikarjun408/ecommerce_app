import { createHmac, timingSafeEqual } from 'crypto';

const SESSION_MS = 8 * 60 * 60 * 1000;

export function getAdminAuthConfig() {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const secret = process.env.ADMIN_SESSION_SECRET;
  const emails = (process.env.ADMIN_GOOGLE_EMAILS ?? '')
    .split(',').map(email => email.trim().toLowerCase()).filter(Boolean);
  if (!clientId || !secret || !/^[a-f0-9]{64}$/i.test(secret) || emails.length === 0) return null;
  return { clientId, secret, emails };
}

type AdminAuthConfig = NonNullable<ReturnType<typeof getAdminAuthConfig>>;

function signature(payload: string, config: AdminAuthConfig) {
  return createHmac('sha256', config.secret).update(config.clientId).update(':').update(payload).digest('hex');
}

export function createAdminSession(email: string, config: AdminAuthConfig) {
  const payload = Buffer.from(JSON.stringify({ email, expires: Date.now() + SESSION_MS })).toString('base64url');
  return `${payload}.${signature(payload, config)}`;
}

export function validAdminSession(authorization: string | undefined, config: AdminAuthConfig) {
  const token = /^Bearer ([A-Za-z0-9_-]+)\.([a-f0-9]{64})$/.exec(authorization ?? '');
  if (!token) return false;
  const expected = Buffer.from(signature(token[1], config), 'hex');
  if (!timingSafeEqual(Buffer.from(token[2], 'hex'), expected)) return false;
  try {
    const data: unknown = JSON.parse(Buffer.from(token[1], 'base64url').toString('utf8'));
    if (!data || typeof data !== 'object' || !('email' in data) || !('expires' in data)) return false;
    return typeof data.email === 'string' && config.emails.includes(data.email)
      && typeof data.expires === 'number' && Number.isSafeInteger(data.expires) && data.expires > Date.now();
  } catch {
    return false;
  }
}
