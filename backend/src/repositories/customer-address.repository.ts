import type { DeliveryAddress } from '../domain/delivery-address';
import { CustomerAddress } from '../models';
import type { AddressStore } from '../services/ports';

export class MongoCustomerAddressRepository implements AddressStore {
  async find(customerUid: string) {
    return CustomerAddress.findById(customerUid).lean();
  }

  async upsert(customerUid: string, address: DeliveryAddress) {
    await CustomerAddress.findByIdAndUpdate(customerUid, { $set: { address } }, { upsert: true, runValidators: true });
  }
}
