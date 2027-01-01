import mongoose, { Schema, Document } from 'mongoose';
import { measurementUnits, type MeasurementUnit, validQuantity } from '../domain/catalog-fields';
import { orderStatuses, type OrderStatus } from '../domain/order-status';
import type { IProduct } from './product';
import type { IUser } from './user';

export interface IOrder extends Document {
  orderNumber: string;
  user: Schema.Types.ObjectId | IUser;
  customerUid?: string;
  customerEmail?: string;
  customerPhone?: string;
  submissionFingerprint?: string;
  status: OrderStatus;
  paymentStatus: 'pending' | 'paid' | 'failed' | 'refunded';
  paymentMethod: 'credit_card' | 'debit_card' | 'wallet' | 'bank_transfer' | 'cod' | 'none';
  subtotal: number;
  tax: number;
  shipping: number;
  discount: number;
  total: number;
  billingAddress: {
    street: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
  shippingAddress: {
    recipientName?: string;
    phone?: string;
    street: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
  items: Array<{
    product: Schema.Types.ObjectId | IProduct;
    productName: string;
    productSlug: string;
    quantity: number;
    unit: MeasurementUnit;
    price: number;
    total: number;
    reservedQuantity?: number;
    attributes?: {
      [key: string]: any;
    };
  }>;
  notes?: string;
  metadata: {
    [key: string]: any;
  };
  createdAt: Date;
  updatedAt: Date;
}

const OrderSchema = new Schema<IOrder>({
  orderNumber: { type: String, required: true, unique: true },
  user: { type: Schema.Types.ObjectId, ref: 'User' },
  customerUid: { type: String },
  customerEmail: { type: String },
  customerPhone: { type: String },
  submissionFingerprint: { type: String },
  status: {
    type: String,
    enum: orderStatuses,
    default: 'pending'
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'paid', 'failed', 'refunded'],
    default: 'pending'
  },
  paymentMethod: {
    type: String,
    enum: ['credit_card', 'debit_card', 'wallet', 'bank_transfer', 'cod', 'none'],
    default: 'credit_card'
  },
  subtotal: { type: Number, required: true, min: 0 },
  tax: { type: Number, required: true, min: 0 },
  shipping: { type: Number, required: true, min: 0 },
  discount: { type: Number, default: 0, min: 0 },
  total: { type: Number, required: true, min: 0 },
  billingAddress: {
    street: { type: String, required: true },
    city: { type: String, required: true },
    state: { type: String, required: true },
    postalCode: { type: String, required: true },
    country: { type: String, required: true },
  },
  shippingAddress: {
    recipientName: { type: String, trim: true },
    phone: { type: String, trim: true },
    street: { type: String, required: true },
    city: { type: String, required: true },
    state: { type: String, required: true },
    postalCode: { type: String, required: true },
    country: { type: String, required: true },
  },
  items: [
    {
      product: { type: Schema.Types.ObjectId, ref: 'Product' },
      productName: { type: String, required: true },
      productSlug: { type: String, required: true },
      quantity: { type: Number, required: true, validate: { validator: (value: number) => value > 0 && validQuantity(value), message: 'Order quantity must be positive with at most three decimal places.' } },
      unit: { type: String, enum: measurementUnits, default: 'piece' },
      price: { type: Number, required: true, min: 0 },
      total: { type: Number, required: true, min: 0 },
      reservedQuantity: { type: Number, default: 0, validate: { validator: validQuantity, message: 'Invalid reserved quantity.' } },
      attributes: { type: Map, of: Schema.Types.Mixed },
    }
  ],
  notes: { type: String },
  metadata: { type: Map, of: Schema.Types.Mixed },
}, { timestamps: true });

OrderSchema.pre('validate', function () {
  for (const [index, item] of this.items.entries()) {
    if (item.unit === 'piece' && !Number.isInteger(item.quantity)) {
      this.invalidate(`items.${index}.quantity`, 'Order quantity must be a whole number for pieces.');
    }
  }
});

OrderSchema.index({ user: 1, createdAt: -1 });
OrderSchema.index({ orderNumber: 1, status: 1 });
OrderSchema.index({ customerUid: 1, createdAt: -1 });

export const Order = mongoose.model<IOrder>('Order', OrderSchema);
