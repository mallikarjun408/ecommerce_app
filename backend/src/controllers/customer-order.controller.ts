import type { Customer } from '../domain/types';
import { asyncHandler } from '../middleware/error.middleware';
import type { OrderPlacementService } from '../services/order-placement.service';

export function createCustomerOrderController(placement: OrderPlacementService) {
  return {
    create: asyncHandler(async (req, res) => {
      const data = await placement.place(res.locals.customer as Customer, req.body);
      res.status(201).json({ success: true, data });
    }),
  };
}
