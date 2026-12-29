import { Request, Response, NextFunction } from 'express';
import { Order } from '../../config/schemas';
import { asyncHandler, ApiError } from '../../middleware/error.middleware';

// @desc    Get all orders
// @route   GET /api/admin/orders
// @access  Admin
export const getOrders = asyncHandler(async (req: Request, res: Response) => {
  const { page = 1, limit = 20, search, userId, status, paymentStatus } = req.query;

  const filter: Record<string, any> = {};
  if (search) {
    filter.$or = [
      { orderNumber: { $regex: search, $options: 'i' } },
      { 'billingAddress.city': { $regex: search, $options: 'i' } },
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
    { new: true }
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