import { Request, Response, NextFunction } from 'express';
import { Category } from '../../config/schemas';
import { asyncHandler, ApiError } from '../../middleware/error.middleware';

// @desc    Get all categories
// @route   GET /api/admin/categories
// @access  Admin
export const getCategories = asyncHandler(async (req: Request, res: Response) => {
  const { page = 1, limit = 20, search, parentId, isActive } = req.query;

  const filter: Record<string, any> = {};
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { slug: { $regex: search, $options: 'i' } },
    ];
  }
  if (parentId !== undefined) filter.parentId = parentId;
  if (isActive !== undefined) filter.isActive = isActive === 'true';

  const skip = (Number(page) - 1) * Number(limit);
  const categories = await Category.find(filter)
    .sort({ sortOrder: 1, name: 1 })
    .skip(skip)
    .limit(Number(limit));
  const total = await Category.countDocuments(filter);

  res.json({
    success: true,
    data: categories,
    pagination: {
      page: Number(page),
      limit: Number(limit),
      total,
      pages: Math.ceil(total / Number(limit)),
    },
  });
});

// @desc    Get single category
// @route   GET /api/admin/categories/:id
// @access  Admin
export const getCategoryById = asyncHandler(async (req: Request, res: Response) => {
  const category = await Category.findById(req.params.id);
  if (!category) throw new ApiError(404, 'Category not found');
  res.json({ success: true, data: category });
});

// @desc    Create category
// @route   POST /api/admin/categories
// @access  Admin
export const createCategory = asyncHandler(async (req: Request, res: Response) => {
  const category = await Category.create(req.body);
  res.status(201).json({ success: true, data: category });
});

// @desc    Update category
// @route   PUT /api/admin/categories/:id
// @access  Admin
export const updateCategory = asyncHandler(async (req: Request, res: Response) => {
  const category = await Category.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!category) throw new ApiError(404, 'Category not found');
  res.json({ success: true, data: category });
});

// @desc    Delete category
// @route   DELETE /api/admin/categories/:id
// @access  Admin
export const deleteCategory = asyncHandler(async (req: Request, res: Response) => {
  const category = await Category.findByIdAndDelete(req.params.id);
  if (!category) throw new ApiError(404, 'Category not found');
  res.json({ success: true, message: 'Category deleted successfully' });
});