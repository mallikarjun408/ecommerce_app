import { Request, Response } from 'express';
import { Order, Product } from '../../config/schemas';
import { ApiError, asyncHandler } from '../../middleware/error.middleware';

function parseDate(value: unknown, name: string): Date | undefined {
  if (value === undefined || value === '') return undefined;
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new ApiError(400, `${name} must be a date in YYYY-MM-DD format.`);
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new ApiError(400, `${name} is not a valid date.`);
  }
  return date;
}

export const getDashboard = asyncHandler(async (req: Request, res: Response) => {
  const start = parseDate(req.query.startDate, 'Start date');
  const end = parseDate(req.query.endDate, 'End date');
  if (start && end && start > end) throw new ApiError(400, 'Start date must not be after end date.');
  const rawPage = req.query.stockPage ?? '1';
  if (typeof rawPage !== 'string' || !/^[1-9]\d*$/.test(rawPage) || !Number.isSafeInteger(Number(rawPage))
    || !Number.isSafeInteger((Number(rawPage) - 1) * 20)) {
    throw new ApiError(400, 'Stock page must be a positive whole number.');
  }
  const stockPage = Number(rawPage);
  const orderFilter: { createdAt?: { $gte?: Date; $lt?: Date } } = {};
  if (start || end) {
    orderFilter.createdAt = {};
    if (start) orderFilter.createdAt.$gte = start;
    if (end) orderFilter.createdAt.$lt = new Date(end.getTime() + 24 * 60 * 60 * 1000);
  }

  const [inventory, orders] = await Promise.all([
    Product.aggregate([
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
          { $skip: (stockPage - 1) * 20 },
          { $limit: 20 },
          { $project: { name: 1, sku: 1, status: 1, unit: 1, quantity: 1, threshold: 1, minimum: 1, tracked: 1, backorder: 1, available: 1 } },
        ],
      } },
    ]),
    Order.aggregate([
      { $match: orderFilter },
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
    ]),
  ]);
  const inventoryFacet = inventory[0];
  const orderFacet = orders[0];
  if (!inventoryFacet || !orderFacet) throw new Error('Dashboard aggregation returned no result.');
  const inventoryTotals = inventoryFacet.totals[0] ?? {
    totalProducts: 0, activeProducts: 0, availableProducts: 0, unavailableProducts: 0, lowStockProducts: 0, attentionProducts: 0,
  };
  const orderTotals = orderFacet.totals[0] ?? { totalOrders: 0, deliveredOrders: 0, deliveredRevenue: 0 };
  res.json({
    success: true,
    data: {
      inventory: { ...inventoryTotals, alerts: inventoryFacet.alerts, stock: inventoryFacet.stock, stockPage, stockPages: Math.ceil(inventoryTotals.totalProducts / 20) },
      sales: {
        ...orderTotals,
        averageOrderValue: orderTotals.deliveredOrders ? orderTotals.deliveredRevenue / orderTotals.deliveredOrders : 0,
        history: orderFacet.history,
      },
    },
  });
});
