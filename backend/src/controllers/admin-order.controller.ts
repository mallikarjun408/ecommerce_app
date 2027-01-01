import { parsePage } from '../domain/pagination';
import { asyncHandler } from '../middleware/error.middleware';
import type { AdminOrderService } from '../services/admin-order.service';
import { sendPage } from './responses';

export function createAdminOrderController(orders: AdminOrderService) {
  return {
    list: asyncHandler(async (req, res) => {
      const page = parsePage(req.query);
      sendPage(res, await orders.list(req.query, page), page);
    }),
    get: asyncHandler(async (req, res) => {
      res.json({ success: true, data: await orders.get(req.params.id) });
    }),
    updateStatus: asyncHandler(async (req, res) => {
      res.json({ success: true, data: await orders.updateStatus(req.params.id, req.body.status) });
    }),
    updatePaymentStatus: asyncHandler(async (req, res) => {
      res.json({ success: true, data: await orders.updatePaymentStatus(req.params.id, req.body.paymentStatus) });
    }),
    stats: asyncHandler(async (req, res) => {
      res.json({ success: true, data: await orders.stats(req.query) });
    }),
  };
}
