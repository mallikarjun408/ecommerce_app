import type { Customer } from '../domain/types';
import { asyncHandler } from '../middleware/error.middleware';
import type { AddressService } from '../services/address.service';
import { sendPrivate } from './responses';

export function createCustomerAddressController(addresses: AddressService) {
  return {
    get: asyncHandler(async (_req, res) => {
      sendPrivate(res, await addresses.get((res.locals.customer as Customer).uid));
    }),
    save: asyncHandler(async (req, res) => {
      sendPrivate(res, await addresses.save((res.locals.customer as Customer).uid, req.body));
    }),
  };
}
