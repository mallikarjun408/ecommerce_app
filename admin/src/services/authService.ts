import type { AdminHttpClient } from './http';
import type { AdminSession } from './http';

export class AdminAuthService {
  constructor(private readonly http: AdminHttpClient, private readonly session: AdminSession) {}

  isSignedIn() { return this.session.getToken() !== null; }

  async getGoogleClientId() {
    const { data } = await this.http.request<{ clientId: string }>('/auth/config');
    if (typeof data?.clientId !== 'string' || !data.clientId) throw new Error('Invalid Google sign-in configuration.');
    return data.clientId;
  }

  async signIn(credential: string) {
    const { data } = await this.http.request<{ token: string }>('/login', {
      method: 'POST',
      body: JSON.stringify({ credential }),
    });
    if (typeof data?.token !== 'string' || !data.token) throw new Error('Invalid sign-in response from the server.');
    this.session.setToken(data.token);
  }

  signOut() { this.session.clear(); }
}
