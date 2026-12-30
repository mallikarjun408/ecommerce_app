import type { Product } from './types';

export type Cart = Record<string, { product: Product; quantity: number }>;
const scale = 1000;

export function quantityRules(product: Product) {
  return {
    minimum: product.minimumQuantity ?? 1,
    increment: product.orderIncrement ?? 1,
    unit: product.unit ?? 'piece',
  };
}

export function availableStock({ stock }: Product) {
  if (!stock || !stock.trackInventory || stock.allowBackorder) {
    return Infinity;
  }
  return stock.quantity;
}

export function setQuantity(cart: Cart, product: Product, quantity: number): Cart {
  if (!Number.isFinite(quantity)) throw new Error('Quantity must be a finite number.');
  const next = { ...cart };
  if (quantity <= 0) {
    delete next[product._id];
  } else {
    const { minimum, increment } = quantityRules(product);
    const minimumUnits = Math.round(minimum * scale);
    const incrementUnits = Math.round(increment * scale);
    const requestedUnits = Math.round(quantity * scale);
    if (minimumUnits <= 0 || incrementUnits <= 0 || Math.abs(quantity * scale - requestedUnits) > 1e-7
      || requestedUnits < minimumUnits || (requestedUnits - minimumUnits) % incrementUnits !== 0) {
      throw new Error('Quantity must follow the product minimum and increment.');
    }
    const stock = availableStock(product);
    const stockUnits = stock === Infinity ? Infinity : Math.round(stock * scale);
    if (stockUnits < minimumUnits) {
      delete next[product._id];
    } else {
      const requestedSteps = (requestedUnits - minimumUnits) / incrementUnits;
      const availableSteps = Math.floor((stockUnits - minimumUnits) / incrementUnits);
      next[product._id] = { product, quantity: (minimumUnits + Math.min(requestedSteps, availableSteps) * incrementUnits) / scale };
    }
  }
  return next;
}

export const cartCount = (cart: Cart) => Object.keys(cart).length;

export const cartTotal = (cart: Cart) => Object.values(cart).reduce((sum, item) => sum + item.product.price * item.quantity, 0);
