import type { CustomerProfile } from '../domain/customer-profile';
import { CustomerProfileModel } from '../models';
import type { ProfileStore } from '../services/ports';

export class MongoCustomerProfileRepository implements ProfileStore {
  async find(customerUid: string) {
    const saved = await CustomerProfileModel.findById(customerUid).lean();
    return saved ? { name: saved.name, photo: saved.photo ?? '' } : null;
  }

  async upsert(customerUid: string, profile: CustomerProfile) {
    await CustomerProfileModel.findByIdAndUpdate(customerUid, { $set: profile }, { upsert: true, runValidators: true });
  }
}
