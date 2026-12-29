import { createHash } from 'crypto';
import mongoose from 'mongoose';
import { Product, Order } from '../config/schemas';
import { validQuantity } from '../config/catalog-fields';
import { ApiError, asyncHandler } from '../middleware/error.middleware';

type Customer = { uid: string; email?: string; phone?: string };
type Address = { recipientName: string; phone: string; street: string; city: string; state: string; postalCode: string; country: string };
type InputItem = { productId: string; quantity: number };

function parseOrder(body: unknown): { submissionId: string; address: Address; items: InputItem[] } {
  if (!body || typeof body !== 'object') throw new ApiError(400, 'Invalid order.');
  const input = body as Record<string, unknown>;
  if (typeof input.submissionId !== 'string' || !/^[a-f0-9-]{36}$/i.test(input.submissionId)) {
    throw new ApiError(400, 'Invalid submission identifier.');
  }
  if (!input.address || typeof input.address !== 'object' || Array.isArray(input.address)) {
    throw new ApiError(400, 'A delivery address is required.');
  }
  const source = input.address as Record<string, unknown>;
  const fields = ['recipientName', 'phone', 'street', 'city', 'state', 'postalCode', 'country'] as const;
  const address = {} as Address;
  for (const field of fields) {
    const value = source[field];
    if (typeof value !== 'string' || !value.trim() || value.trim().length > 120) {
      throw new ApiError(400, `A valid ${field} is required.`);
    }
    address[field] = value.trim();
  }
  if (!Array.isArray(input.items) || input.items.length < 1 || input.items.length > 50) {
    throw new ApiError(400, 'An order must contain between 1 and 50 products.');
  }
  const seen = new Set<string>();
  const items = input.items.map((item: unknown) => {
    if (!item || typeof item !== 'object') throw new ApiError(400, 'Invalid order item.');
    const value = item as Record<string, unknown>;
    if (typeof value.productId !== 'string' || !/^[a-f\d]{24}$/i.test(value.productId)
      || typeof value.quantity !== 'number' || value.quantity <= 0 || !validQuantity(value.quantity)) {
      throw new ApiError(400, 'Invalid product or quantity.');
    }
    const productId = value.productId.toLowerCase();
    if (seen.has(productId)) throw new ApiError(400, 'Products may not be repeated in an order.');
    seen.add(productId);
    return { productId, quantity: value.quantity };
  });
  items.sort((a, b) => a.productId.localeCompare(b.productId));
  return { submissionId: input.submissionId.toLowerCase(), address, items };
}

function digest(value: string) {
  return createHash('sha256').update(value).digest('hex');
}

export const createOrder = asyncHandler(async (req, res) => {
  const customer = res.locals.customer as Customer;
  const { submissionId, address, items } = parseOrder(req.body);
  const id = new mongoose.Types.ObjectId(digest(`${customer.uid}\0${submissionId}`).slice(0, 24));
  const fingerprint = digest(JSON.stringify({ address, items }));
  const orderNumber = `ORD-${id.toHexString().toUpperCase()}`;
  let result: { orderNumber: string; total: number } | undefined;
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const existing = await Order.findById(id).session(session);
      if (existing) {
        if (existing.customerUid !== customer.uid || existing.submissionFingerprint !== fingerprint) {
          throw new ApiError(409, 'This order submission does not match the previous attempt.');
        }
        result = { orderNumber: existing.orderNumber, total: existing.total };
        return;
      }
      const products = await Product.find({ _id: { $in: items.map(item => item.productId) } }).session(session);
      const byId = new Map(products.map(product => [String(product._id), product]));
      let totalCents = 0;
      const orderItems = [];
      for (const item of items) {
        const product = byId.get(item.productId);
        if (!product || product.status !== 'active') throw new ApiError(409, 'A product is no longer available.');
        const minimum = product.minimumQuantity ?? 1;
        const increment = product.orderIncrement ?? 1;
        const requested = Math.round(item.quantity * 1000);
        const min = Math.round(minimum * 1000);
        const step = Math.round(increment * 1000);
        if (min <= 0 || step <= 0 || requested < min || (requested - min) % step !== 0
          || (product.unit === 'piece' && !Number.isInteger(item.quantity))) {
          throw new ApiError(409, `The quantity for ${product.name} no longer meets its ordering rules.`);
        }
        let reservedQuantity = 0;
        if (product.stock?.trackInventory) {
          const available = Math.round(product.stock.quantity * 1000);
          if (!Number.isFinite(available) || available < 0) throw new ApiError(409, `Stock for ${product.name} is invalid.`);
          if (!product.stock.allowBackorder && available < requested) {
            throw new ApiError(409, `There is not enough stock for ${product.name}.`);
          }
          const reserved = Math.min(available, requested);
          reservedQuantity = reserved / 1000;
          if (reserved > 0) {
            await Product.updateOne({ _id: product._id }, { $set: { 'stock.quantity': (available - reserved) / 1000 } }, { session });
          }
        }
        const cents = Math.round(product.price * item.quantity * 100);
        if (!Number.isSafeInteger(cents) || cents < 0 || !Number.isSafeInteger(totalCents + cents)) {
          throw new ApiError(409, `The price for ${product.name} is invalid.`);
        }
        totalCents += cents;
        orderItems.push({
          product: product._id, productName: product.name, productSlug: product.slug,
          quantity: item.quantity, unit: product.unit ?? 'piece', price: product.price,
          total: cents / 100, reservedQuantity,
        });
      }
      const total = totalCents / 100;
      await Order.create([{
        _id: id, orderNumber, customerUid: customer.uid, customerEmail: customer.email,
        customerPhone: customer.phone, submissionFingerprint: fingerprint, items: orderItems,
        subtotal: total, tax: 0, shipping: 0, discount: 0, total,
        shippingAddress: address, billingAddress: address,
        status: 'pending', paymentStatus: 'pending', paymentMethod: 'none',
      }], { session });
      result = { orderNumber, total };
    });
  } catch (error) {
    if (typeof error === 'object' && error && 'code' in error && error.code === 20) {
      throw new ApiError(503, 'Order submission requires a MongoDB replica set or Atlas.');
    } else if (typeof error === 'object' && error && 'code' in error && error.code === 11000) {
      const existing = await Order.findById(id);
      if (existing?.customerUid === customer.uid && existing.submissionFingerprint === fingerprint) {
        result = { orderNumber: existing.orderNumber, total: existing.total };
      } else {
        throw error;
      }
    } else {
      throw error;
    }
  } finally {
    await session.endSession();
  }
  if (!result) throw new Error('Order transaction completed without a result.');
  res.status(201).json({ success: true, data: result });
});
