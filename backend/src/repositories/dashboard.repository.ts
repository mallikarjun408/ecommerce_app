import type { DateRange } from '../domain/dashboard-query';
import { Order, Product } from '../models';
import type { DashboardStore } from '../services/ports';

export class MongoDashboardRepository implements DashboardStore {
  async inventory(skip: number, limit: number) {
    const [facets] = await Product.aggregate([
      { $project: {
        name: 1, sku: 1, status: 1,
        unit: { $ifNull: ['$unit', 'piece'] },
        quantity: { $ifNull: ['$stock.quantity', 0] },
        threshold: { $ifNull: ['$stock.lowStockThreshold', 10] },
        minimum: { $ifNull: ['$minimumQuantity', 1] },
        tracked: { $ifNull: ['$stock.trackInventory', true] },
        backorder: { $ifNull: ['$stock.allowBackorder', false] },
      } },
      { $set: {
        available: { $and: [
          { $eq: ['$status', 'active'] },
          { $or: [{ $eq: ['$tracked', false] }, '$backorder', { $gte: ['$quantity', '$minimum'] }] },
        ] },
        lowStock: { $and: [
          { $eq: ['$status', 'active'] }, '$tracked', { $lte: ['$quantity', '$threshold'] },
        ] },
      } },
      { $set: {
        needsAttention: { $and: [
          { $eq: ['$status', 'active'] }, '$tracked',
          { $or: ['$lowStock', { $eq: ['$available', false] }] },
        ] },
      } },
      { $facet: {
        totals: [{ $group: {
          _id: null,
          totalProducts: { $sum: 1 },
          activeProducts: { $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] } },
          availableProducts: { $sum: { $cond: ['$available', 1, 0] } },
          unavailableProducts: { $sum: { $cond: [{ $and: [{ $eq: ['$status', 'active'] }, { $eq: ['$available', false] }] }, 1, 0] } },
          lowStockProducts: { $sum: { $cond: ['$lowStock', 1, 0] } },
          attentionProducts: { $sum: { $cond: ['$needsAttention', 1, 0] } },
        } }],
        alerts: [
          { $match: { needsAttention: true } },
          { $sort: { available: 1, name: 1, _id: 1 } },
          { $limit: 10 },
          { $project: { name: 1, sku: 1, unit: 1, quantity: 1, threshold: 1, minimum: 1, available: 1 } },
        ],
        stock: [
          { $sort: { name: 1, _id: 1 } },
          { $skip: skip },
          { $limit: limit },
          { $project: { name: 1, sku: 1, status: 1, unit: 1, quantity: 1, threshold: 1, minimum: 1, tracked: 1, backorder: 1, available: 1 } },
        ],
      } },
    ]);
    return facets;
  }

  async sales({ from, before }: DateRange) {
    const match: { createdAt?: { $gte?: Date; $lt?: Date } } = {};
    if (from || before) {
      match.createdAt = {};
      if (from) match.createdAt.$gte = from;
      if (before) match.createdAt.$lt = before;
    }
    const [facets] = await Order.aggregate([
      { $match: match },
      { $facet: {
        totals: [{ $group: {
          _id: null,
          totalOrders: { $sum: 1 },
          deliveredOrders: { $sum: { $cond: [{ $eq: ['$status', 'delivered'] }, 1, 0] } },
          deliveredRevenue: { $sum: { $cond: [{ $eq: ['$status', 'delivered'] }, '$total', 0] } },
        } }],
        history: [
          { $match: { status: 'delivered' } },
          { $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: 'UTC', onNull: 'Unknown date' } },
            orders: { $sum: 1 }, revenue: { $sum: '$total' },
          } },
          { $sort: { _id: -1 } },
          { $project: { _id: 0, date: '$_id', orders: 1, revenue: 1 } },
        ],
      } },
    ]);
    return facets;
  }
}
