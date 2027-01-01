import { ApiError } from './api-error';
import { validQuantity } from './catalog-fields';
import type { OrderableProduct, StockedProduct } from './types';

// Quantities are compared as integer thousandths to avoid floating point errors.
const thousandths = (value: number) => Math.round(value * 1000);

export function assertOrderable(product: OrderableProduct | undefined, quantity: number): asserts product is OrderableProduct {
  if (!product || product.status !== 'active') throw new ApiError(409, 'A product is no longer available.');
  const requested = thousandths(quantity);
  const min = thousandths(product.minimumQuantity ?? 1);
  const step = thousandths(product.orderIncrement ?? 1);
  if (min <= 0 || step <= 0 || requested < min || (requested - min) % step !== 0
    || (product.unit === 'piece' && !Number.isInteger(quantity))) {
    throw new ApiError(409, `The quantity for ${product.name} no longer meets its ordering rules.`);
  }
}

export function planReservation(product: StockedProduct, quantity: number): { reservedQuantity: number; remaining?: number } {
  if (!product.stock?.trackInventory) return { reservedQuantity: 0 };
  const requested = thousandths(quantity);
  const available = thousandths(product.stock.quantity);
  if (!Number.isFinite(available) || available < 0) throw new ApiError(409, `Stock for ${product.name} is invalid.`);
  if (!product.stock.allowBackorder && available < requested) {
    throw new ApiError(409, `There is not enough stock for ${product.name}.`);
  }
  const reserved = Math.min(available, requested);
  return { reservedQuantity: reserved / 1000, ...(reserved > 0 ? { remaining: (available - reserved) / 1000 } : {}) };
}

export function restoredQuantity(product: StockedProduct, productName: string, reserved: number) {
  const quantity = Math.round(product.stock.quantity * 1000 + reserved * 1000) / 1000;
  if (!validQuantity(quantity) || (product.unit === 'piece' && !Number.isInteger(quantity))) {
    throw new ApiError(409, `Cannot restore stock for ${productName}; adjust its inventory first.`);
  }
  return quantity;
}

export function lineCents(product: OrderableProduct, quantity: number, runningTotal: number) {
  const cents = Math.round(product.price * quantity * 100);
  if (!Number.isSafeInteger(cents) || cents < 0 || !Number.isSafeInteger(runningTotal + cents)) {
    throw new ApiError(409, `The price for ${product.name} is invalid.`);
  }
  return cents;
}
