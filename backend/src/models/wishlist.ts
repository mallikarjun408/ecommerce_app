import mongoose, { Schema, Document } from 'mongoose';
import type { IProduct } from './product';
import type { IUser } from './user';

export interface IWishlist extends Document {
  user: Schema.Types.ObjectId | IUser;
  product: Schema.Types.ObjectId | IProduct;
  notes?: string;
  createdAt: Date;
}

const WishlistSchema = new Schema<IWishlist>({
  user: { type: Schema.Types.ObjectId, ref: 'User' },
  product: { type: Schema.Types.ObjectId, ref: 'Product' },
  notes: { type: String },
}, { timestamps: true });

export const Wishlist = mongoose.model<IWishlist>('Wishlist', WishlistSchema);
