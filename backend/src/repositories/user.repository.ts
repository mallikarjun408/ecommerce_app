import { skipFor, type PageRequest } from '../domain/pagination';
import { User } from '../models';
import type { Criteria, CrudService, UserStatusStore } from '../services/ports';

// Users have no business rules yet, so the repository serves the CRUD contract directly.
export class MongoUserRepository implements CrudService, UserStatusStore {
  async list({ search, role, status }: Criteria, page: PageRequest) {
    const filter: Record<string, any> = {};
    if (search) {
      filter.$or = [
        { email: { $regex: search, $options: 'i' } },
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } },
      ];
    }
    if (role) filter.role = role;
    if (status) filter.status = status;

    const items = await User.find(filter).select('-password').sort({ createdAt: -1 }).skip(skipFor(page)).limit(page.limit);
    return { items, total: await User.countDocuments(filter) };
  }

  async get(id: string) { return User.findById(id).select('-password'); }
  async create(data: unknown) { return User.create(data); }
  async remove(id: string) { return User.findByIdAndDelete(id); }

  async update(id: string, data: unknown) {
    return User.findByIdAndUpdate(id, data as object, { new: true, runValidators: true }).select('-password');
  }

  async setStatus(id: string, status: unknown) {
    return User.findByIdAndUpdate(id, { status }, { new: true }).select('-password');
  }
}
