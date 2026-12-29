import { OAuth2Client } from 'google-auth-library';

const client = new OAuth2Client();

export async function verifyGoogleIdentity(credential: string, clientId: string): Promise<string | null> {
  const ticket = await client.verifyIdToken({ idToken: credential, audience: clientId });
  const identity = ticket.getPayload();
  if (!identity?.sub || !identity.email || !identity.email_verified) return null;

  const email = identity.email.toLowerCase();
  const domain = email.split('@')[1];
  if (!domain || (domain !== 'gmail.com' && identity.hd?.toLowerCase() !== domain)) return null;
  return email;
}
