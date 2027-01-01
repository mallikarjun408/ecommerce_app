import { ApiError } from '../domain/api-error';
import { orderIdentity, parseOrderRequest, type OrderLine } from '../domain/order-request';
import { assertOrderable, lineCents } from '../domain/order-rules';
import type { Customer } from '../domain/types';
import type { InventoryService } from './inventory.service';
import type { NewOrderItem, PlacedOrder, PlacementOrderStore, StockStore, Transaction, UnitOfWork } from './ports';

type Confirmation = { orderNumber: string; total: number };

const errorCode = (error: unknown) => (typeof error === 'object' && error && 'code' in error ? error.code : undefined);

export class OrderPlacementService {
  constructor(
    private readonly orders: PlacementOrderStore,
    private readonly stock: Pick<StockStore, 'findMany'>,
    private readonly inventory: Pick<InventoryService, 'reserve'>,
    private readonly unitOfWork: UnitOfWork,
  ) {}

  async place(customer: Customer, body: unknown): Promise<Confirmation> {
    const request = parseOrderRequest(body);
    const { id, orderNumber, fingerprint } = orderIdentity(customer.uid, request);
    const isSameSubmission = (order: PlacedOrder) =>
      order.customerUid === customer.uid && order.submissionFingerprint === fingerprint;
    let result: Confirmation | undefined;
    try {
      await this.unitOfWork.run(async transaction => {
        const existing = await this.orders.findById(id, transaction);
        if (existing) {
          if (!isSameSubmission(existing)) throw new ApiError(409, 'This order submission does not match the previous attempt.');
          result = { orderNumber: existing.orderNumber, total: existing.total };
          return;
        }
        const { items, total } = await this.buildItems(request.items, transaction);
        await this.orders.insert({ id, orderNumber, fingerprint, customer, address: request.address, items, total }, transaction);
        result = { orderNumber, total };
      });
    } catch (error) {
      if (errorCode(error) === 20) throw new ApiError(503, 'Order submission requires a MongoDB replica set or Atlas.');
      if (errorCode(error) !== 11000) throw error;
      // A concurrent retry of this submission may have created the order first.
      const existing = await this.orders.findById(id);
      if (!existing || !isSameSubmission(existing)) throw error;
      result = { orderNumber: existing.orderNumber, total: existing.total };
    }
    if (!result) throw new Error('Order transaction completed without a result.');
    return result;
  }

  private async buildItems(lines: OrderLine[], transaction: Transaction) {
    const products = await this.stock.findMany(lines.map(line => line.productId), transaction);
    const byId = new Map(products.map(product => [String(product._id), product]));
    let totalCents = 0;
    const items: NewOrderItem[] = [];
    for (const { productId, quantity } of lines) {
      const product = byId.get(productId);
      assertOrderable(product, quantity);
      const reservedQuantity = await this.inventory.reserve(product, quantity, transaction);
      const cents = lineCents(product, quantity, totalCents);
      totalCents += cents;
      items.push({
        product: product._id, productName: product.name, productSlug: product.slug,
        quantity, unit: product.unit ?? 'piece', price: product.price,
        total: cents / 100, reservedQuantity,
      });
    }
    return { items, total: totalCents / 100 };
  }
}
