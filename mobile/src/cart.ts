import type { Product } from './api';

export type Cart = Record<string, { product: Product; quantity: number }>;

export function availableStock({ stock }: Product) {
  if (!stock || !stock.trackInventory || stock.allowBackorder) {
    return Infinity;
  }
  return stock.quantity;
}

export function setQuantity(cart: Cart, product: Product, quantity: number): Cart {
  const next = { ...cart };
  if (quantity <= 0) {
    delete next[product._id];
  } else {
    next[product._id] = { product, quantity: Math.min(quantity, availableStock(product)) };
  }
  return next;
}

export const cartCount = (cart: Cart) => Object.values(cart).reduce((sum, item) => sum + item.quantity, 0);

export const cartTotal = (cart: Cart) => Object.values(cart).reduce((sum, item) => sum + item.product.price * item.quantity, 0);
