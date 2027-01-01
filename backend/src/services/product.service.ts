import { ApiError } from '../domain/api-error';
import type { PageRequest } from '../domain/pagination';
import type { CategoryLookup, Criteria, CrudService, EditableProduct, ProductStore } from './ports';

export class ProductService implements CrudService {
  constructor(private readonly products: ProductStore, private readonly categories: CategoryLookup) {}

  list(criteria: Criteria, page: PageRequest) { return this.products.list(criteria, page); }
  get(id: string) { return this.products.findById(id); }
  remove(id: string) { return this.products.delete(id); }

  async create(data: unknown) {
    return this.save(this.products.build(data));
  }

  async update(id: string, data: unknown) {
    const product = await this.products.findForUpdate(id);
    if (!product) return null;
    const { stock, ...updates } = data as Record<string, unknown>;
    product.set(updates);
    if (stock !== undefined) {
      if (!stock || typeof stock !== 'object' || Array.isArray(stock)) throw new ApiError(400, 'Stock must be an object.');
      // Set fields one by one so that omitted stock settings are kept.
      for (const [field, value] of Object.entries(stock)) product.set(`stock.${field}`, value);
    }
    return this.save(product);
  }

  private async save(product: EditableProduct) {
    await product.validate();
    if (product.category) {
      const category = await this.categories.findById(product.category);
      if (!category) throw new ApiError(400, 'Category not found.');
      if (!category.allowedUnits.includes(product.unit)) throw new ApiError(400, 'Unit is not allowed for this category.');
    }
    await product.save();
    return product;
  }
}
