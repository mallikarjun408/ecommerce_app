import { parseDeliveryAddress } from '../domain/delivery-address';
import type { AddressStore } from './ports';

export class AddressService {
  constructor(private readonly addresses: AddressStore) {}

  async get(customerUid: string) {
    return (await this.addresses.find(customerUid))?.address ?? null;
  }

  async save(customerUid: string, body: unknown) {
    const address = parseDeliveryAddress(body);
    await this.addresses.upsert(customerUid, address);
    return address;
  }
}
