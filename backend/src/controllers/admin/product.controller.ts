import { Request, Response, NextFunction } from 'express';
import { Product } from '../../config/schemas';
import { asyncHandler, ApiError } from '../../middleware/error.middleware';

// @desc    Get all products
// @route   GET /api/admin/products
// @access  Admin
export const getProducts = asyncHandler(async (req: Request, res: Response) => {
  const { page = 1, limit = 20, search, categoryId, status, isActive } = req.query;

  const filter: Record<string, any> = {};
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { slug: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
    ];
  }
  if (categoryId) filter.category = categoryId;
  if (status) filter.status = status;
  if (isActive !== undefined) filter.isActive = isActive === 'true';

  const skip = (Number(page) - 1) * Number(limit);
  const products = await Product.find(filter)
    .populate('category subcategory')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(Number(limit));
  const total = await Product.countDocuments(filter);

  res.json({
    success: true,
    data: products,
    pagination: {
      page: Number(page),
      limit: Number(limit),
      total,
      pages: Math.ceil(total / Number(limit)),
    },
  });
});

// @desc    Get single product
// @route   GET /api/admin/products/:id
// @access  Admin
export const getProductById = asyncHandler(async (req: Request, res: Response) => {
  const product = await Product.findById(req.params.id).populate('category subcategory');
  if (!product) throw new ApiError(404, 'Product not found');
  res.json({ success: true, data: product });
});

// @desc    Create product
// @route   POST /api/admin/products
// @access  Admin
export const createProduct = asyncHandler(async (req: Request, res: Response) => {
  const product = await Product.create(req.body);
  res.status(201).json({ success: true, data: product });
});

// @desc    Update product
// @route   PUT /api/admin/products/:id
// @access  Admin
export const updateProduct = asyncHandler(async (req: Request, res: Response) => {
  const product = await Product.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!product) throw new ApiError(404, 'Product not found');
  res.json({ success: true, data: product });
});

// @desc    Delete product
// @route   DELETE /api/admin/products/:id
// @access  Admin
export const deleteProduct = asyncHandler(async (req: Request, res: Response) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) throw new ApiError(404, 'Product not found');
  res.json({ success: true, message: 'Product deleted successfully' });
});