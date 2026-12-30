import type { HttpClient, TokenStore } from './http';

export class AuthService {
  constructor(private readonly http: HttpClient, private readonly tokens: TokenStore) {}

  isSignedIn() { return this.tokens.getToken() !== null; }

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
    this.tokens.setToken(data.token);
  }
}
