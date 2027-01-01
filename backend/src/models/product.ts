import mongoose, { Schema, Document } from 'mongoose';
import { measurementUnits, type MeasurementUnit, validImageUrl, validQuantity } from '../domain/catalog-fields';
import type { ICategory } from './category';

export interface IProduct extends Document {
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

ProductSchema.index({ slug: 1, isActive: 1, status: 1 });
ProductSchema.index({ 'stock.quantity': 1 });
ProductSchema.index({ 'price': 1 });
ProductSchema.index({ 'ratings.average': -1 });

export const Product = mongoose.model<IProduct>('Product', ProductSchema);
