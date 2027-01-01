import { quantityRules, setQuantity } from './cart';
import type { Product } from './types';

/** The quantity to add when buying a product again, or null if it cannot be added now. */
export function reorderQuantity(product: Product, lastQuantity: number): number | null {
  for (const quantity of [lastQuantity, quantityRules(product).minimum]) {
    try {
      return setQuantity({}, product, quantity)[product._id]?.quantity ?? null;
    } catch {
      // The product's ordering rules changed since it was last bought.
    }
  }
  return null;
}
