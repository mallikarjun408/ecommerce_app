import { Router } from 'express';
import { Category, Product } from '../config/schemas';
import { asyncHandler } from '../middleware/error.middleware';

// Public and read-only: select fields explicitly so internal data is never exposed.
const router = Router();

router.get('/products', asyncHandler(async (req, res) => {
  const products = await Product.find({ status: 'active' })
    .select('name description price category images unit minimumQuantity orderIncrement stock.quantity stock.trackInventory stock.allowBackorder')
    .populate('category', 'name')
    .sort({ createdAt: -1 })
    .limit(100);
  res.json({ success: true, data: products });
}));

router.get('/categories', asyncHandler(async (req, res) => {
  const categories = await Category.find({ isActive: true }).select('name imageUrl').sort({ sortOrder: 1, name: 1 }).limit(100);
  res.json({ success: true, data: categories });
}));

export default router;
