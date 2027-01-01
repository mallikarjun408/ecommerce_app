import { ApiError } from '../domain/api-error';
import { assertKnownStatus, assertTransition, type OrderStatus } from '../domain/order-status';
import type { PageRequest } from '../domain/pagination';
import type { InventoryService } from './inventory.service';
import type { AdminOrderStore, Criteria, Transaction, UnitOfWork } from './ports';

function found<T>(order: T): NonNullable<T> {
  if (!order) throw new ApiError(404, 'Order not found');
  return order;
}

export class AdminOrderService {
  constructor(
    private readonly orders: AdminOrderStore,
    private readonly inventory: Pick<InventoryService, 'release'>,
    private readonly unitOfWork: UnitOfWork,
  ) {}

  list(criteria: Criteria, page: PageRequest) { return this.orders.list(criteria, page); }

  async get(id: string) {
    return found(await this.orders.findDetailed(id));
  }

  async updateStatus(id: string, status: unknown) {
    const existing = found(await this.orders.findById(id));
    // Only customer orders reserve stock, so only they follow the strict workflow.
    if (!existing.customerUid) return found(await this.orders.updateStatus(id, status));
    assertKnownStatus(status);
    await this.unitOfWork.run(transaction => this.transition(id, status, transaction));
    return this.orders.findDetailed(id);
  }

  async updatePaymentStatus(id: string, paymentStatus: unknown) {
    return found(await this.orders.updatePaymentStatus(id, paymentStatus));
  }

  stats({ startDate, endDate }: Criteria) {
    return this.orders.stats({
      from: startDate ? new Date(startDate as string) : undefined,
      to: endDate ? new Date(endDate as string) : undefined,
    });
  }

  private async transition(id: string, status: OrderStatus, transaction: Transaction) {
    const order = found(await this.orders.findById(id, transaction));
    assertTransition(order.status, status);
    if (status === 'cancelled' && order.status !== 'cancelled') {
      await this.inventory.release(order.items, transaction);
    }
    order.status = status;
    await this.orders.save(order, transaction);
  }
}
