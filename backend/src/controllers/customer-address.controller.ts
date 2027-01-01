import type { Response } from 'express';
import type { Customer } from '../domain/types';
import { asyncHandler } from '../middleware/error.middleware';
import type { AddressService } from '../services/address.service';

function sendAddress(res: Response, data: unknown) {
  res.set('Cache-Control', 'no-store');
  res.json({ success: true, data });
}

export function createCustomerAddressController(addresses: AddressService) {
  return {
    get: asyncHandler(async (_req, res) => {
      sendAddress(res, await addresses.get((res.locals.customer as Customer).uid));
    }),
    save: asyncHandler(async (req, res) => {
      sendAddress(res, await addresses.save((res.locals.customer as Customer).uid, req.body));
    }),
  };
}
