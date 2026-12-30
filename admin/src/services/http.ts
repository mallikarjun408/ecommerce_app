export type ApiResponse<T = unknown> = {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  details?: unknown[];
  pagination?: { page: number; pages: number; total: number; limit: number };
};

export interface AdminSession {
  getToken(): string | null;
  setToken(token: string): void;
  clear(): void;
}

export class HttpAdminSession implements AdminSession {
  constructor(private readonly storage: Storage = sessionStorage, private readonly tokenKey = 'admin-token') {}

  getToken() { return this.storage.getItem(this.tokenKey); }
  setToken(token: string) { this.storage.setItem(this.tokenKey, token); }
  clear() { this.storage.removeItem(this.tokenKey); }
}

export class AdminHttpClient {
  constructor(
    private readonly baseUrl: string,
    private readonly session: AdminSession,
    private readonly onUnauthorized: () => void,
  ) {}

  async request<T = unknown>(endpoint: string, options: RequestInit = {}): Promise<ApiResponse<T>> {
    const token = this.session.getToken();
    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    });
    const data = await response.json().catch(() => null) as ApiResponse<T> | null;

    if (response.status === 401 && token) this.onUnauthorized();
    if (!response.ok || !data) {
      const message = data?.message || `API error: ${response.status}. Check that the backend is reachable.`;
      const details = Array.isArray(data?.details)
        ? data.details.filter((detail): detail is string => typeof detail === 'string').join(' ')
        : '';
      throw new Error(details ? `${message}: ${details}` : message);
    }
    return data;
  }
}
