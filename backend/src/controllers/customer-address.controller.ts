import { parseDeliveryAddress } from '../config/delivery-address';
import { CustomerAddress } from '../config/schemas';
import { asyncHandler } from '../middleware/error.middleware';

export const getAddress = asyncHandler(async (_req, res) => {
  const customer = res.locals.customer as { uid: string };
  const saved = await CustomerAddress.findById(customer.uid).lean();
  res.set('Cache-Control', 'no-store');
  res.json({ success: true, data: saved?.address ?? null });
});

export const saveAddress = asyncHandler(async (req, res) => {
  const customer = res.locals.customer as { uid: string };
  const address = parseDeliveryAddress(req.body);
  await CustomerAddress.findByIdAndUpdate(customer.uid, { $set: { address } }, { upsert: true, runValidators: true });
  res.set('Cache-Control', 'no-store');
  res.json({ success: true, data: address });
});
