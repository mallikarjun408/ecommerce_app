import type { Customer } from '../domain/types';
import { asyncHandler } from '../middleware/error.middleware';
import type { CustomerProfileService } from '../services/customer-profile.service';
import { sendPrivate } from './responses';

export function createCustomerProfileController(profiles: CustomerProfileService) {
  return {
    get: asyncHandler(async (_req, res) => {
      sendPrivate(res, await profiles.get((res.locals.customer as Customer).uid));
    }),
    save: asyncHandler(async (req, res) => {
      sendPrivate(res, await profiles.save((res.locals.customer as Customer).uid, req.body));
    }),
  };
}
