import type { PageRequest } from '../domain/pagination';
import type { CustomerOrderHistory } from './ports';

const ACTIVE_LIMIT = 10;
const FREQUENT_LIMIT = 6;

export class CustomerHistoryService {
  constructor(private readonly history: CustomerOrderHistory) {}

  list(customerUid: string, page: PageRequest) { return this.history.list(customerUid, page); }

  async summary(customerUid: string) {
    const [activeOrders, frequentItems] = await Promise.all([
      this.history.active(customerUid, ACTIVE_LIMIT),
      this.history.frequentItems(customerUid, FREQUENT_LIMIT),
    ]);
    return { activeOrders, frequentItems };
  }
}
