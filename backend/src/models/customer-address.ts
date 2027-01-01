import mongoose, { Schema } from 'mongoose';
import type { DeliveryAddress } from '../domain/delivery-address';

export interface ICustomerAddress {
  _id: string;
  address: DeliveryAddress;
}

const CustomerAddressSchema = new Schema<ICustomerAddress>({
  _id: { type: String, required: true },
  address: {
    recipientName: { type: String, required: true },
    phone: { type: String, required: true },
    street: { type: String, required: true },
    city: { type: String, required: true },
    state: { type: String, required: true },
    postalCode: { type: String, required: true },
    country: { type: String, required: true },
  },
}, { timestamps: true });

export const CustomerAddress = mongoose.model<ICustomerAddress>('CustomerAddress', CustomerAddressSchema);
