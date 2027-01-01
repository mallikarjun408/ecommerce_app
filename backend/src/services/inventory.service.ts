import { ApiError } from '../domain/api-error';
import { planReservation, restoredQuantity } from '../domain/order-rules';
import type { ReservedItem, StockedProduct } from '../domain/types';
import type { StockStore, Transaction } from './ports';

export class InventoryService {
  constructor(private readonly stock: StockStore) {}

  async reserve(product: StockedProduct, quantity: number, transaction: Transaction) {
    const { reservedQuantity, remaining } = planReservation(product, quantity);
    if (remaining !== undefined) await this.stock.setQuantity(product._id, remaining, transaction);
    return reservedQuantity;
  }

  async release(items: ReservedItem[], transaction: Transaction) {
    for (const item of items) {
      if (!item.reservedQuantity) continue;
      const product = await this.stock.findById(item.product, transaction);
      if (!product) throw new ApiError(409, `Cannot restore stock for ${item.productName}; the product no longer exists.`);
      const quantity = restoredQuantity(product, item.productName, item.reservedQuantity);
      await this.stock.setQuantity(product._id, quantity, transaction);
      item.reservedQuantity = 0;
    }
  }
}
