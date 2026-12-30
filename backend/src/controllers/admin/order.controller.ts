import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { Order, Product } from '../../config/schemas';
import { validQuantity } from '../../config/catalog-fields';
import { asyncHandler, ApiError } from '../../middleware/error.middleware';

// @desc    Get all orders
// @route   GET /api/admin/orders
// @access  Admin
export const getOrders = asyncHandler(async (req: Request, res: Response) => {
  const { page = 1, limit = 20, search, userId, status, paymentStatus } = req.query;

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

  const skip = (Number(page) - 1) * Number(limit);
  const orders = await Order.find(filter)
    .populate('user', 'firstName lastName email')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(Number(limit));
  const total = await Order.countDocuments(filter);

  res.json({
    success: true,
    data: orders,
    pagination: {
      page: Number(page),
      limit: Number(limit),
      total,
      pages: Math.ceil(total / Number(limit)),
    },
  });
});

// @desc    Get single order
// @route   GET /api/admin/orders/:id
// @access  Admin
export const getOrderById = asyncHandler(async (req: Request, res: Response) => {
  const order = await Order.findById(req.params.id).populate('user', 'firstName lastName email');
  if (!order) throw new ApiError(404, 'Order not found');
  res.json({ success: true, data: order });
});

// @desc    Update order status
// @route   PATCH /api/admin/orders/:id/status
// @access  Admin
export const updateOrderStatus = asyncHandler(async (req: Request, res: Response) => {
  const existing = await Order.findById(req.params.id);
  if (!existing) throw new ApiError(404, 'Order not found');
  if (existing.customerUid) {
    const valid = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'returned'];
    if (!valid.includes(req.body.status)) throw new ApiError(400, 'Invalid order status.');
    const session = await mongoose.startSession();
    try {
      await session.withTransaction(async () => {
        const order = await Order.findById(req.params.id).session(session);
        if (!order) throw new ApiError(404, 'Order not found');
        if (order.status === 'cancelled' && req.body.status !== 'cancelled') {
          throw new ApiError(409, 'A cancelled order cannot be reopened. Create a new order instead.');
        }
        const transitions: Record<string, string[]> = {
          pending: ['confirmed', 'processing', 'shipped', 'delivered', 'cancelled'],
          confirmed: ['processing', 'shipped', 'delivered', 'cancelled'],
          processing: ['shipped', 'delivered', 'cancelled'],
          shipped: ['delivered', 'returned'],
          delivered: ['returned'],
          returned: [],
          cancelled: [],
        };
        if (order.status !== req.body.status && !transitions[order.status]?.includes(req.body.status)) {
          throw new ApiError(409, 'That order status transition is not allowed.');
        }
        if (req.body.status === 'cancelled' && order.status !== 'cancelled') {
          for (const item of order.items) {
            if (!item.reservedQuantity) continue;
            const product = await Product.findById(item.product).session(session);
            if (!product) throw new ApiError(409, `Cannot restore stock for ${item.productName}; the product no longer exists.`);
            const quantity = Math.round(product.stock.quantity * 1000 + item.reservedQuantity * 1000) / 1000;
            if (!validQuantity(quantity) || (product.unit === 'piece' && !Number.isInteger(quantity))) {
              throw new ApiError(409, `Cannot restore stock for ${item.productName}; adjust its inventory first.`);
            }
            await Product.updateOne({ _id: product._id }, { $set: { 'stock.quantity': quantity } }, { session });
            item.reservedQuantity = 0;
          }
        }
        order.status = req.body.status;
        await order.save({ session });
      });
    } finally {
      await session.endSession();
    }
    const order = await Order.findById(req.params.id).populate('user', 'firstName lastName email');
    return res.json({ success: true, data: order });
  }
  const order = await Order.findByIdAndUpdate(
    req.params.id,
    { status: req.body.status },
    { new: true }
  ).populate('user', 'firstName lastName email');
  if (!order) throw new ApiError(404, 'Order not found');
  res.json({ success: true, data: order });
});

// @desc    Update order payment status
// @route   PATCH /api/admin/orders/:id/payment-status
// @access  Admin
export const updatePaymentStatus = asyncHandler(async (req: Request, res: Response) => {
  const order = await Order.findByIdAndUpdate(
    req.params.id,
    { paymentStatus: req.body.paymentStatus },
    { new: true, runValidators: true }
  ).populate('user', 'firstName lastName email');
  if (!order) throw new ApiError(404, 'Order not found');
  res.json({ success: true, data: order });
});

// @desc    Get order stats/report
// @route   GET /api/admin/orders/stats
// @access  Admin
export const getOrderStats = asyncHandler(async (req: Request, res: Response) => {
  const { startDate, endDate } = req.query;

  const filter: Record<string, any> = {};
  if (startDate || endDate) {
    filter.createdAt = {};
    if (startDate) filter.createdAt.$gte = new Date(startDate as string);
    if (endDate) filter.createdAt.$lte = new Date(endDate as string);
  }

  const totalOrders = await Order.countDocuments(filter);
  const deliveredOrders = await Order.countDocuments({ ...filter, status: 'delivered' });
  const cancelledOrders = await Order.countDocuments({ ...filter, status: 'cancelled' });
  const failedPayments = await Order.countDocuments({ ...filter, paymentStatus: 'failed' });
  const pendingPayments = await Order.countDocuments({ ...filter, paymentStatus: 'pending' });

  // Calculate revenue (excluding cancelled/returned orders)
  const revenuePipeline = [
    { $match: { ...filter, status: 'delivered' } },
    { $group: { _id: null, totalRevenue: { $sum: '$total' }, averageOrderValue: { $avg: '$total' } } }
  ];
  const revenueResult = (await Order.aggregate(revenuePipeline))[0] || { totalRevenue: 0, averageOrderValue: 0 };

  res.json({
    success: true,
    data: {
      totalOrders,
      deliveredOrders,
      cancelledOrders,
      failedPayments,
      pendingPayments,
      revenue: revenueResult.totalRevenue,
      averageOrderValue: revenueResult.averageOrderValue,
    },
  });
});