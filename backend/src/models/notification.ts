import mongoose, { Schema, Document } from 'mongoose';
import type { IUser } from './user';

export interface INotification extends Document {
  user: Schema.Types.ObjectId | IUser;
  type: 'order_status' | 'price_drop' | 'new_arrival' | 'marketing' | 'system';
  title: string;
  message: string;
  data?: {
    orderId?: string;
    productId?: string;
    link?: string;
  };
  isRead: boolean;
  createdAt: Date;
}

const NotificationSchema = new Schema<INotification>({
  user: { type: Schema.Types.ObjectId, ref: 'User' },
  type: {
    type: String,
    enum: ['order_status', 'price_drop', 'new_arrival', 'marketing', 'system'],
    required: true
  },
  title: { type: String, required: true },
  message: { type: String, required: true },
  data: { type: Map, of: Schema.Types.Mixed },
  isRead: { type: Boolean, default: false },
}, { timestamps: true });

NotificationSchema.index({ user: 1, isRead: 1 });

export const Notification = mongoose.model<INotification>('Notification', NotificationSchema);
