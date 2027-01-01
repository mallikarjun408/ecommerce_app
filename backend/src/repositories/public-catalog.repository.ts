import { Category, Product } from '../models';
import type { PublicCatalog } from '../services/ports';

// Public and read-only: select fields explicitly so internal data is never exposed.
export class MongoPublicCatalog implements PublicCatalog {
  async activeProducts() {
    return Product.find({ status: 'active' })
      .select('name description price category images unit minimumQuantity orderIncrement stock.quantity stock.trackInventory stock.allowBackorder')
      .populate('category', 'name')
      .sort({ createdAt: -1 })
      .limit(100);
  }

  async activeCategories() {
    return Category.find({ isActive: true }).select('name imageUrl').sort({ sortOrder: 1, name: 1 }).limit(100);
  }
}
