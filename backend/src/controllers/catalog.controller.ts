import { asyncHandler } from '../middleware/error.middleware';
import type { PublicCatalog } from '../services/ports';

export function createCatalogController(catalog: PublicCatalog) {
  return {
    products: asyncHandler(async (_req, res) => {
      res.json({ success: true, data: await catalog.activeProducts() });
    }),
    categories: asyncHandler(async (_req, res) => {
      res.json({ success: true, data: await catalog.activeCategories() });
    }),
  };
}
