import { API_URL } from './config';
import type { CustomerUser } from './auth';

export type Category = { _id: string; name: string };
export type MeasurementUnit = 'kg' | 'g' | 'l' | 'ml' | 'piece';

export type Product = {
  _id: string;
  name: string;
  description?: string;
  price: number;
  unit?: MeasurementUnit;
  minimumQuantity?: number;
  orderIncrement?: number;
  category?: { _id: string; name: string } | null;
  stock?: { quantity: number; trackInventory: boolean; allowBackorder: boolean };
  images?: { url: string }[];
};

export type DeliveryAddress = {
  recipientName: string; phone: string; street: string; city: string;
  state: string; postalCode: string; country: string;
};
export type OrderSubmission = {
  submissionId: string;
  address: DeliveryAddress;
  items: { productId: string; quantity: number }[];
};
export type OrderConfirmation = { orderNumber: string; total: number };

export class OrderError extends Error {
  constructor(message: string, public readonly status: number) { super(message); }
}

export async function submitOrder(user: CustomerUser, order: OrderSubmission): Promise<OrderConfirmation> {
  const token = await user.getIdToken();
  const response = await fetch(`${API_URL}/api/v1/customer/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(order),
  });
  const body: unknown = await response.json().catch(() => null);
  if (!body || typeof body !== 'object' || !('success' in body)) {
    throw new Error('The server returned an invalid response. Retry this same order.');
  }
  if (!response.ok || body.success !== true) {
    const message = 'message' in body && typeof body.message === 'string' ? body.message : 'Order submission failed.';
    throw new OrderError(message, response.status);
  }
  if (!('data' in body) || !body.data || typeof body.data !== 'object'
    || !('orderNumber' in body.data) || typeof body.data.orderNumber !== 'string'
    || !('total' in body.data) || typeof body.data.total !== 'number' || !Number.isFinite(body.data.total)) {
    throw new Error('The server returned an invalid confirmation. Retry this same order.');
  }
  return { orderNumber: body.data.orderNumber, total: body.data.total };
}

async function get<T>(path: string): Promise<T[]> {
  const response = await fetch(`${API_URL}/api/v1/catalog${path}`);
  if (!response.ok) {
    throw new Error(`Request failed (${response.status})`);
  }
  const body = await response.json();
  return body.data ?? [];
}

export async function loadCatalog() {
  const [products, categories] = await Promise.all([
    get<Product>('/products'),
    get<Category>('/categories'),
  ]);
  return { products, categories };
}
