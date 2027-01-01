import mongoose, { Schema } from 'mongoose';
import type { CustomerProfile } from '../domain/customer-profile';

export interface ICustomerProfile extends CustomerProfile {
  _id: string;
}

const CustomerProfileSchema = new Schema<ICustomerProfile>({
  _id: { type: String, required: true },
  name: { type: String, required: true },
  photo: { type: String, default: '' },
}, { timestamps: true });

export const CustomerProfileModel = mongoose.model<ICustomerProfile>('CustomerProfile', CustomerProfileSchema);
