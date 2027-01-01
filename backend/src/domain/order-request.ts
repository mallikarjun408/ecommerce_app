import { createHash } from 'crypto';
import { ApiError } from './api-error';
import { validQuantity } from './catalog-fields';
import { parseDeliveryAddress, type DeliveryAddress } from './delivery-address';

export type OrderLine = { productId: string; quantity: number };
export type OrderRequest = { submissionId: string; address: DeliveryAddress; items: OrderLine[] };

export function parseOrderRequest(body: unknown): OrderRequest {
  if (!body || typeof body !== 'object') throw new ApiError(400, 'Invalid order.');
  const input = body as Record<string, unknown>;
  if (typeof input.submissionId !== 'string' || !/^[a-f0-9-]{36}$/i.test(input.submissionId)) {
    throw new ApiError(400, 'Invalid submission identifier.');
  }
  const address = parseDeliveryAddress(input.address);
  if (!Array.isArray(input.items) || input.items.length < 1 || input.items.length > 50) {
    throw new ApiError(400, 'An order must contain between 1 and 50 products.');
  }
  const seen = new Set<string>();
  const items = input.items.map((item: unknown) => {
    if (!item || typeof item !== 'object') throw new ApiError(400, 'Invalid order item.');
    const value = item as Record<string, unknown>;
    if (typeof value.productId !== 'string' || !/^[a-f\d]{24}$/i.test(value.productId)
      || typeof value.quantity !== 'number' || value.quantity <= 0 || !validQuantity(value.quantity)) {
      throw new ApiError(400, 'Invalid product or quantity.');
    }
    const productId = value.productId.toLowerCase();
    if (seen.has(productId)) throw new ApiError(400, 'Products may not be repeated in an order.');
    seen.add(productId);
    return { productId, quantity: value.quantity };
  });
  items.sort((a, b) => a.productId.localeCompare(b.productId));
  return { submissionId: input.submissionId.toLowerCase(), address, items };
}

const digest = (value: string) => createHash('sha256').update(value).digest('hex');

// Stored orders depend on these formulas to recognize a retried submission; do not change them.
export function orderIdentity(customerUid: string, { submissionId, address, items }: OrderRequest) {
  const id = digest(`${customerUid}\0${submissionId}`).slice(0, 24);
  return { id, orderNumber: `ORD-${id.toUpperCase()}`, fingerprint: digest(JSON.stringify({ address, items })) };
}
