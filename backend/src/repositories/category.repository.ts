import { skipFor, type PageRequest } from '../domain/pagination';
import { Category } from '../models';
import type { CategoryStore, Criteria } from '../services/ports';

export class MongoCategoryRepository implements CategoryStore {
  async list({ search, parentId, isActive }: Criteria, page: PageRequest) {
    const filter: Record<string, any> = {};
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { slug: { $regex: search, $options: 'i' } },
      ];
    }
    if (parentId !== undefined) filter.parentId = parentId;
    if (isActive !== undefined) filter.isActive = isActive === 'true';

    const items = await Category.find(filter).sort({ sortOrder: 1, name: 1 }).skip(skipFor(page)).limit(page.limit);
    return { items, total: await Category.countDocuments(filter) };
  }

  async findById(id: unknown) { return Category.findById(id); }
  async create(data: unknown) { return Category.create(data); }
  async delete(id: string) { return Category.findByIdAndDelete(id); }
}
