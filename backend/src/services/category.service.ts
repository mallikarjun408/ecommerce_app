import { ApiError } from '../domain/api-error';
import type { PageRequest } from '../domain/pagination';
import type { CategoryStore, Criteria, CrudService, ProductUnitUsage } from './ports';

export class CategoryService implements CrudService {
  constructor(private readonly categories: CategoryStore, private readonly products: ProductUnitUsage) {}

  list(criteria: Criteria, page: PageRequest) { return this.categories.list(criteria, page); }
  get(id: string) { return this.categories.findById(id); }
  create(data: unknown) { return this.categories.create(data); }
  remove(id: string) { return this.categories.delete(id); }

  async update(id: string, data: unknown) {
    const category = await this.categories.findById(id);
    if (!category) return null;
    category.set(data);
    await category.validate();
    if ((data as { allowedUnits?: unknown }).allowedUnits !== undefined
      && await this.products.usesUnitsOutside(category._id, category.allowedUnits)) {
      throw new ApiError(400, 'A product in this category uses a unit you are trying to remove.');
    }
    await category.save();
    return category;
  }
}
