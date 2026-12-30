import { ApiError } from '../middleware/error.helper';

export type DeliveryAddress = {
  recipientName: string; phone: string; street: string; city: string;
  state: string; postalCode: string; country: string;
};

const fields = ['recipientName', 'phone', 'street', 'city', 'state', 'postalCode', 'country'] as const;

export function parseDeliveryAddress(value: unknown): DeliveryAddress {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new ApiError(400, 'A delivery address is required.');
  }
  const source = value as Record<string, unknown>;
  const address = {} as DeliveryAddress;
  for (const field of fields) {
    const entry = source[field];
    if (typeof entry !== 'string' || !entry.trim() || entry.trim().length > 120) {
      throw new ApiError(400, `A valid ${field} is required.`);
    }
    address[field] = entry.trim();
  }
  return address;
}
