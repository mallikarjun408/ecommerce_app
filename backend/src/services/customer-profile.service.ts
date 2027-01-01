import { parseCustomerProfile } from '../domain/customer-profile';
import type { ProfileStore } from './ports';

export class CustomerProfileService {
  constructor(private readonly profiles: ProfileStore) {}

  get(customerUid: string) { return this.profiles.find(customerUid); }

  async save(customerUid: string, body: unknown) {
    const profile = parseCustomerProfile(body);
    await this.profiles.upsert(customerUid, profile);
    return profile;
  }
}
