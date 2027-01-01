import type { MeasurementUnit } from '../domain/catalog-fields';
import { skipFor, type PageRequest } from '../domain/pagination';
import type { OrderableProduct } from '../domain/types';
import { Product } from '../models';
import type { Criteria, ProductStore, ProductUnitUsage, StockStore, Transaction } from '../services/ports';
import { sessionOf } from './unit-of-work';

export class MongoProductRepository implements ProductStore, ProductUnitUsage {
  async list({ search, categoryId, status, isActive }: Criteria, page: PageRequest) {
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

    const items = await Product.find(filter)
      .populate('category subcategory')
      .sort({ createdAt: -1 })
      .skip(skipFor(page))
      .limit(page.limit);
    return { items, total: await Product.countDocuments(filter) };
  }

  async findById(id: string) { return Product.findById(id).populate('category subcategory'); }
  async findForUpdate(id: string) { return Product.findById(id); }
  build(data: unknown) { return new Product(data as object); }
  async delete(id: string) { return Product.findByIdAndDelete(id); }

  async usesUnitsOutside(categoryId: unknown, allowedUnits: MeasurementUnit[]) {
    // Products saved before units existed have no unit field and count as pieces.
    const incompatible = [
      { unit: { $exists: true, $nin: allowedUnits } },
      ...(!allowedUnits.includes('piece') ? [{ unit: { $exists: false } }] : []),
    ];
    return !!(await Product.exists({ category: categoryId, $or: incompatible }));
  }
}

export class MongoStockRepository implements StockStore {
  async findById(id: unknown, transaction: Transaction) {
    return Product.findById(id).session(sessionOf(transaction));
  }

  async findMany(ids: string[], transaction: Transaction): Promise<OrderableProduct[]> {
    return Product.find({ _id: { $in: ids } }).session(sessionOf(transaction));
  }

  async setQuantity(id: unknown, quantity: number, transaction: Transaction) {
    await Product.updateOne({ _id: id }, { $set: { 'stock.quantity': quantity } }, { session: sessionOf(transaction) });
  }
}
