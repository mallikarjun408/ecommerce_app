// The signed-in customer's profile and order history.
import type { CustomerUser } from './auth';
import { API_URL } from './config';
import type { CustomerOrder, CustomerProfile, FrequentItem } from './types';

type Body = { success?: boolean; message?: string; data?: any; pagination?: { pages: number } };

async function request(user: CustomerUser, path: string, options: { method?: string; body?: string } = {}): Promise<Body> {
  const token = await user.getIdToken();
  const response = await fetch(`${API_URL}/api/v1/customer${path}`, {
    ...options,
    headers: { Authorization: `Bearer ${token}`, ...(options.body ? { 'Content-Type': 'application/json' } : {}) },
  });
  const body: Body | null = await response.json().catch(() => null);
  if (!response.ok || body?.success !== true) {
    throw new Error(body?.message || 'Could not reach your account. Please try again.');
  }
  return body;
}

export async function loadProfile(user: CustomerUser): Promise<CustomerProfile | null> {
  return (await request(user, '/profile')).data;
}

export async function saveProfile(user: CustomerUser, profile: CustomerProfile): Promise<CustomerProfile> {
  return (await request(user, '/profile', { method: 'PUT', body: JSON.stringify(profile) })).data;
}

export async function loadSummary(user: CustomerUser): Promise<{ activeOrders: CustomerOrder[]; frequentItems: FrequentItem[] }> {
  const { data } = await request(user, '/summary');
  if (!Array.isArray(data?.activeOrders) || !Array.isArray(data.frequentItems)) {
    throw new Error('The server returned an invalid summary.');
  }
  return data;
}

export async function loadOrders(user: CustomerUser, page: number): Promise<{ orders: CustomerOrder[]; pages: number }> {
  const { data, pagination } = await request(user, `/orders?page=${page}`);
  if (!Array.isArray(data) || !pagination) throw new Error('The server returned an invalid order history.');
  return { orders: data, pages: pagination.pages };
}
