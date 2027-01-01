import { parseBoundedPage } from '../domain/pagination';
import type { Customer } from '../domain/types';
import { asyncHandler } from '../middleware/error.middleware';
import type { CustomerHistoryService } from '../services/customer-history.service';
import { sendPage, sendPrivate } from './responses';

export function createCustomerHistoryController(history: CustomerHistoryService) {
  return {
    list: asyncHandler(async (req, res) => {
      const page = parseBoundedPage(req.query);
      res.set('Cache-Control', 'no-store');
      sendPage(res, await history.list((res.locals.customer as Customer).uid, page), page);
    }),
    summary: asyncHandler(async (_req, res) => {
      sendPrivate(res, await history.summary((res.locals.customer as Customer).uid));
    }),
  };
}
