import type { OrderSubmission } from './types';

const key = (uid: string) => `customer-pending-order:${uid}`;

export function readPendingOrder(uid: string): OrderSubmission | null {
  const stored = sessionStorage.getItem(key(uid));
  if (!stored) return null;
  const value: unknown = JSON.parse(stored);
  if (!value || typeof value !== 'object' || !('submissionId' in value)
    || typeof value.submissionId !== 'string' || !('address' in value)
    || !value.address || typeof value.address !== 'object'
    || !('items' in value) || !Array.isArray(value.items)) {
    throw new Error('The saved order attempt cannot be read. Contact the store before placing another order.');
  }
  const address = value.address;
  if (!value.items.every((item: unknown) => item && typeof item === 'object'
      && 'productId' in item && typeof item.productId === 'string'
      && 'quantity' in item && typeof item.quantity === 'number')) {
    throw new Error('The saved order attempt cannot be read. Contact the store before placing another order.');
  }
  const recipientName = 'recipientName' in address ? address.recipientName : undefined;
  const phone = 'phone' in address ? address.phone : undefined;
  const street = 'street' in address ? address.street : undefined;
  const city = 'city' in address ? address.city : undefined;
  const state = 'state' in address ? address.state : undefined;
  const postalCode = 'postalCode' in address ? address.postalCode : undefined;
  const country = 'country' in address ? address.country : undefined;
  if (typeof recipientName !== 'string' || typeof phone !== 'string' || typeof street !== 'string'
    || typeof city !== 'string' || typeof state !== 'string'
    || typeof postalCode !== 'string' || typeof country !== 'string') {
    throw new Error('The saved order attempt cannot be read. Contact the store before placing another order.');
  }
  const items = value.items.map((item: { productId: string; quantity: number }) => ({
    productId: item.productId, quantity: item.quantity,
  }));
  return { submissionId: value.submissionId, address: { recipientName, phone, street, city, state, postalCode, country }, items };
}

export function savePendingOrder(uid: string, order: OrderSubmission): void {
  sessionStorage.setItem(key(uid), JSON.stringify(order));
}

export function clearPendingOrder(uid: string): void {
  sessionStorage.removeItem(key(uid));
}

export function newSubmissionId(): string {
  return crypto.randomUUID();
}
