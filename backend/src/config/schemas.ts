import mongoose, { Schema, Document } from 'mongoose';
import { measurementUnits, type MeasurementUnit, validImageUrl, validQuantity } from './catalog-fields';
import type { DeliveryAddress } from './delivery-address';

// Extend Document type for cleaner typing
interface ICategory extends Document {
  name: string;
  description?: string;
  slug: string;
  parentId?: string;
  sortOrder: number;
  isActive: boolean;
  allowedUnits: MeasurementUnit[];
  imageUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}

interface IProduct extends Document {
  name: string;
  slug: string;
  description: string;
  shortDescription?: string;
  price: number;
  unit: MeasurementUnit;
  minimumQuantity: number;
  orderIncrement: number;
  compareAtPrice?: number;
  sku: string;
  barcode?: string;
  tags: string[];
  category: Schema.Types.ObjectId | ICategory;
  subcategory?: Schema.Types.ObjectId;
  brand?: string;
  status: 'draft' | 'active' | 'inactive' | 'archived';
  isFeatured: boolean;
  isDigital: boolean;
  isWishlistEligible: boolean;
  stock: {
    quantity: number;
    lowStockThreshold: number;
    trackInventory: boolean;
    allowBackorder: boolean;
  };
  images: {
    url: string;
    alt?: string;
    isPrimary: boolean;
    sortOrder: number;
  }[];
  variants: {
    sku: string;
    attributes: {
      name: string;
      value: string | number;
    }[];
    priceAdjustment: number;
    stock: number;
    isAvailable: boolean;
  }[];
  specifications: {
    key: string;
    value: string;
  }[];
  ratings: {
    average: number;
    count: number;
    distribution: {
      [star: number]: number;
    };
  };
  reviewsCount: number;
  salePrice?: {
    startDate: Date;
    endDate: Date;
    percentage: number;
  };
  dimensions: {
    length: number;
    width: number;
    height: number;
    weight: number;
  };
  metadata: {
    [key: string]: any;
  };
  createdAt: Date;
  updatedAt: Date;
}

interface IUser extends Document {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
  address: {
    street: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
  role: 'customer' | 'admin' | 'super-admin';
  status: 'active' | 'inactive' | 'suspended';
  isEmailVerified: boolean;
  isPhoneVerified: boolean;
  loginAttempts: number;
  lockUntil?: Date;
  createdAt: Date;
  updatedAt: Date;
}

interface IOrder extends Document {
  orderNumber: string;
  user: Schema.Types.ObjectId | IUser;
  customerUid?: string;
  customerEmail?: string;
  customerPhone?: string;
  submissionFingerprint?: string;
  status: 'pending' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'returned';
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

interface ICustomerAddress {
  _id: string;
  address: DeliveryAddress;
}

interface IReview extends Document {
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

interface IWishlist extends Document {
  user: Schema.Types.ObjectId | IUser;
  product: Schema.Types.ObjectId | IProduct;
  notes?: string;
  createdAt: Date;
}

interface INotification extends Document {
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

// Category Schema
const CategorySchema = new Schema<ICategory>({
  name: { type: String, required: true, trim: true },
  description: { type: String, trim: true },
  slug: { type: String, required: true, unique: true, lowercase: true },
  parentId: { type: String, trim: true },
  sortOrder: { type: Number, default: 0 },
  isActive: { type: Boolean, default: true },
  allowedUnits: {
    type: [{ type: String, enum: measurementUnits }],
    default: ['piece'],
    validate: {
      validator: (units: string[]) => units.length > 0 && new Set(units).size === units.length,
      message: 'Select at least one unit without duplicates.',
    },
  },
  imageUrl: { type: String, trim: true, validate: { validator: validImageUrl, message: 'Image must be an HTTP or HTTPS URL.' } },
}, { timestamps: true });

// Product Schema
const ProductSchema = new Schema<IProduct>({
  name: { type: String, required: true, trim: true },
  slug: { type: String, required: true, unique: true, lowercase: true },
  description: { type: String, required: true },
  shortDescription: { type: String, trim: true },
  price: { type: Number, required: true, min: 0 },
  unit: { type: String, enum: measurementUnits, default: 'piece', required: true },
  minimumQuantity: {
    type: Number, default: 1, required: true,
    validate: { validator: (value: number) => value > 0 && validQuantity(value), message: 'Minimum quantity must be positive with at most three decimal places.' },
  },
  orderIncrement: {
    type: Number, default: 1, required: true,
    validate: { validator: (value: number) => value > 0 && validQuantity(value), message: 'Order increment must be positive with at most three decimal places.' },
  },
  compareAtPrice: { type: Number, min: 0 },
  sku: { type: String, required: true, unique: true, trim: true, uppercase: true },
  barcode: { type: String, trim: true },
  tags: [{ type: String, trim: true }],
  category: { type: Schema.Types.ObjectId, ref: 'Category' },
  subcategory: { type: Schema.Types.ObjectId, ref: 'Category' },
  brand: { type: String, trim: true },
  status: {
    type: String,
    enum: ['draft', 'active', 'inactive', 'archived'],
    default: 'active'
  },
  isFeatured: { type: Boolean, default: false },
  isDigital: { type: Boolean, default: false },
  isWishlistEligible: { type: Boolean, default: true },
  stock: {
    quantity: { type: Number, default: 0, validate: { validator: validQuantity, message: 'Stock must be non-negative with at most three decimal places.' } },
    lowStockThreshold: { type: Number, default: 10, validate: { validator: validQuantity, message: 'Low-stock threshold must be non-negative with at most three decimal places.' } },
    trackInventory: { type: Boolean, default: true },
    allowBackorder: { type: Boolean, default: false },
  },
  images: [
    {
      url: { type: String, required: true, trim: true, validate: { validator: validImageUrl, message: 'Image must be an HTTP or HTTPS URL.' } },
      alt: { type: String },
      isPrimary: { type: Boolean, default: false },
      sortOrder: { type: Number, default: 0 },
    }
  ],
  variants: [
    {
      sku: { type: String, required: true, trim: true, uppercase: true },
      attributes: {
        name: { type: String, required: true },
        value: { type: Schema.Types.Mixed, required: true },
      },
      priceAdjustment: { type: Number, default: 0 },
      stock: { type: Number, default: 0, min: 0 },
      isAvailable: { type: Boolean, default: true },
    }
  ],
  specifications: [
    {
      key: { type: String, required: true },
      value: { type: String, required: true },
    }
  ],
  ratings: {
    average: { type: Number, default: 0, min: 0, max: 5 },
    count: { type: Number, default: 0 },
    distribution: {
      type: Map,
      of: Number,
    },
  },
  reviewsCount: { type: Number, default: 0 },
  salePrice: {
    startDate: { type: Date },
    endDate: { type: Date },
    percentage: { type: Number, min: 0, max: 100 },
  },
  dimensions: {
    length: { type: Number, default: 0 },
    width: { type: Number, default: 0 },
    height: { type: Number, default: 0 },
    weight: { type: Number, default: 0 },
  },
  metadata: { type: Map, of: Schema.Types.Mixed },
}, { timestamps: true });

ProductSchema.pre('validate', function () {
  if (this.unit === 'piece') {
    if (!Number.isInteger(this.minimumQuantity)) this.invalidate('minimumQuantity', 'Minimum quantity must be a whole number for pieces.');
    if (!Number.isInteger(this.orderIncrement)) this.invalidate('orderIncrement', 'Order increment must be a whole number for pieces.');
    if (this.stock?.quantity != null && !Number.isInteger(this.stock.quantity)) this.invalidate('stock.quantity', 'Stock must be a whole number for pieces.');
    if (this.stock?.lowStockThreshold != null && !Number.isInteger(this.stock.lowStockThreshold)) this.invalidate('stock.lowStockThreshold', 'Low-stock threshold must be a whole number for pieces.');
  }
});

// User Schema
const UserSchema = new Schema<IUser>({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, minlength: 6 },
  firstName: { type: String, required: true, trim: true },
  lastName: { type: String, required: true, trim: true },
  phone: { type: String, trim: true },
  address: {
    street: { type: String, required: true },
    city: { type: String, required: true },
    state: { type: String, required: true },
    postalCode: { type: String, required: true },
    country: { type: String, required: true },
  },
  role: {
    type: String,
    enum: ['customer', 'admin', 'super-admin'],
    default: 'customer'
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'suspended'],
    default: 'active'
  },
  isEmailVerified: { type: Boolean, default: false },
  isPhoneVerified: { type: Boolean, default: false },
  loginAttempts: { type: Number, default: 0 },
  lockUntil: { type: Date },
}, { timestamps: true });

// Order Schema
const OrderSchema = new Schema<IOrder>({
  orderNumber: { type: String, required: true, unique: true },
  user: { type: Schema.Types.ObjectId, ref: 'User' },
  customerUid: { type: String },
  customerEmail: { type: String },
  customerPhone: { type: String },
  submissionFingerprint: { type: String },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'returned'],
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

// Review Schema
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

// Wishlist Schema
const WishlistSchema = new Schema<IWishlist>({
  user: { type: Schema.Types.ObjectId, ref: 'User' },
  product: { type: Schema.Types.ObjectId, ref: 'Product' },
  notes: { type: String },
}, { timestamps: true });

// Notification Schema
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

// Export models
export const Category = mongoose.model<ICategory>('Category', CategorySchema);
export const Product = mongoose.model<IProduct>('Product', ProductSchema);
export const User = mongoose.model<IUser>('User', UserSchema);
export const Order = mongoose.model<IOrder>('Order', OrderSchema);
export const CustomerAddress = mongoose.model<ICustomerAddress>('CustomerAddress', CustomerAddressSchema);
export const Review = mongoose.model<IReview>('Review', ReviewSchema);
export const Wishlist = mongoose.model<IWishlist>('Wishlist', WishlistSchema);
export const Notification = mongoose.model<INotification>('Notification', NotificationSchema);

// Indexes for performance
CategorySchema.index({ slug: 1, isActive: 1 });
ProductSchema.index({ slug: 1, isActive: 1, status: 1 });
ProductSchema.index({ 'stock.quantity': 1 });
ProductSchema.index({ 'price': 1 });
ProductSchema.index({ 'ratings.average': -1 });
UserSchema.index({ email: 1 });
OrderSchema.index({ user: 1, createdAt: -1 });
OrderSchema.index({ orderNumber: 1, status: 1 });
ReviewSchema.index({ product: 1, user: 1 });
NotificationSchema.index({ user: 1, isRead: 1 });

console.log('MongoDB schemas initialized successfully');