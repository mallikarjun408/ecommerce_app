import { skipFor, type PageRequest } from '../domain/pagination';
import { Order } from '../models';
import type { AdminOrderStore, Criteria, ManagedOrder, NewOrder, PlacementOrderStore, Transaction } from '../services/ports';
import { sessionOf } from './unit-of-work';

const customerFields = 'firstName lastName email';

export class MongoOrderRepository implements AdminOrderStore, PlacementOrderStore {
  async list({ search, userId, status, paymentStatus }: Criteria, page: PageRequest) {
    const filter: Record<string, any> = {};
    if (typeof search === 'string' && search.trim()) {
      const literal = search.trim().slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { orderNumber: { $regex: literal, $options: 'i' } },
        { 'billingAddress.city': { $regex: literal, $options: 'i' } },
      ];
    }
    if (userId) filter.user = userId;
    if (status) filter.status = status;
    if (paymentStatus) filter.paymentStatus = paymentStatus;

    const items = await Order.find(filter)
      .populate('user', customerFields)
      .sort({ createdAt: -1 })
      .skip(skipFor(page))
      .limit(page.limit);
    return { items, total: await Order.countDocuments(filter) };
  }

  async findDetailed(id: string) {
    return Order.findById(id).populate('user', customerFields);
  }

  async findById(id: string, transaction?: Transaction) {
    const query = Order.findById(id);
    return transaction ? query.session(sessionOf(transaction)) : query;
  }

  async save(order: ManagedOrder, transaction: Transaction) {
    // Orders returned by findById are documents, so they can persist themselves.
    await (order as ManagedOrder & InstanceType<typeof Order>).save({ session: sessionOf(transaction) });
  }

  async updateStatus(id: string, status: unknown) {
    return Order.findByIdAndUpdate(id, { status }, { new: true }).populate('user', customerFields);
  }

  async updatePaymentStatus(id: string, paymentStatus: unknown) {
    return Order.findByIdAndUpdate(id, { paymentStatus }, { new: true, runValidators: true }).populate('user', customerFields);
  }

  async insert({ id, orderNumber, fingerprint, customer, address, items, total }: NewOrder, transaction: Transaction) {
    await Order.create([{
      _id: id, orderNumber, customerUid: customer.uid, customerEmail: customer.email,
      customerPhone: customer.phone, submissionFingerprint: fingerprint, items,
      subtotal: total, tax: 0, shipping: 0, discount: 0, total,
      shippingAddress: address, billingAddress: address,
      status: 'pending', paymentStatus: 'pending', paymentMethod: 'none',
    }] as any, { session: sessionOf(transaction) });
  }

  async stats({ from, to }: { from?: Date; to?: Date }) {
    const filter: Record<string, any> = {};
    if (from || to) {
      filter.createdAt = {};
      if (from) filter.createdAt.$gte = from;
      if (to) filter.createdAt.$lte = to;
    }

    const totalOrders = await Order.countDocuments(filter);
    const deliveredOrders = await Order.countDocuments({ ...filter, status: 'delivered' });
    const cancelledOrders = await Order.countDocuments({ ...filter, status: 'cancelled' });
    const failedPayments = await Order.countDocuments({ ...filter, paymentStatus: 'failed' });
    const pendingPayments = await Order.countDocuments({ ...filter, paymentStatus: 'pending' });
    const [revenue = { totalRevenue: 0, averageOrderValue: 0 }] = await Order.aggregate([
      { $match: { ...filter, status: 'delivered' } },
      { $group: { _id: null, totalRevenue: { $sum: '$total' }, averageOrderValue: { $avg: '$total' } } },
    ]);

    return {
      totalOrders, deliveredOrders, cancelledOrders, failedPayments, pendingPayments,
      revenue: revenue.totalRevenue, averageOrderValue: revenue.averageOrderValue,
    };
  }
}
