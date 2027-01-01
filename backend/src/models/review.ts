import mongoose, { Schema, Document } from 'mongoose';
import type { IProduct } from './product';
import type { IUser } from './user';

export interface IReview extends Document {
  user: Schema.Types.ObjectId | IUser;
  product: Schema.Types.ObjectId | IProduct;
  rating: number;
  title?: string;
  content: string;
  images?: string[];
  isVerifiedPurchase: boolean;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: Date;
  updatedAt: Date;
}

const ReviewSchema = new Schema<IReview>({
  user: { type: Schema.Types.ObjectId, ref: 'User' },
  product: { type: Schema.Types.ObjectId, ref: 'Product' },
  rating: { type: Number, required: true, min: 1, max: 5 },
  title: { type: String },
  content: { type: String, required: true },
  images: [{ type: String }],
  isVerifiedPurchase: { type: Boolean, default: false },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'approved'
  },
}, { timestamps: true });

ReviewSchema.index({ product: 1, user: 1 });

export const Review = mongoose.model<IReview>('Review', ReviewSchema);
