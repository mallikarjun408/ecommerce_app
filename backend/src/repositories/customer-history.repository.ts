import { abandonedStatuses, activeStatuses } from '../domain/order-status';
import { skipFor, type PageRequest } from '../domain/pagination';
import { Order } from '../models';
import type { CustomerOrderHistory } from '../services/ports';

// Only what the customer should see; reservation and submission details stay internal.
const customerView = 'orderNumber status paymentStatus total createdAt items.product items.productName items.quantity items.unit items.total';

export class MongoCustomerHistoryRepository implements CustomerOrderHistory {
  async list(customerUid: string, page: PageRequest) {
    const filter = { customerUid };
    const items = await Order.find(filter).select(customerView).sort({ createdAt: -1 }).skip(skipFor(page)).limit(page.limit);
    return { items, total: await Order.countDocuments(filter) };
  }

  async active(customerUid: string, limit: number) {
    return Order.find({ customerUid, status: { $in: activeStatuses } }).select(customerView).sort({ createdAt: -1 }).limit(limit);
  }

  async frequentItems(customerUid: string, limit: number) {
    return Order.aggregate([
      { $match: { customerUid, status: { $nin: [...abandonedStatuses] } } },
      // Newest first, so that $first picks the most recent name and quantity.
      { $sort: { createdAt: -1 } },
      { $unwind: '$items' },
      { $group: {
        _id: '$items.product',
        productName: { $first: '$items.productName' },
        unit: { $first: '$items.unit' },
        lastQuantity: { $first: '$items.quantity' },
        timesOrdered: { $sum: 1 },
        lastOrderedAt: { $max: '$createdAt' },
      } },
      { $sort: { timesOrdered: -1, lastOrderedAt: -1, _id: 1 } },
      { $limit: limit },
      { $project: { _id: 0, productId: '$_id', productName: 1, unit: 1, lastQuantity: 1, timesOrdered: 1 } },
    ]);
  }
}
