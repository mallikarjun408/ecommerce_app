import mongoose, { Schema, Document } from 'mongoose';
import { measurementUnits, type MeasurementUnit, validImageUrl } from '../domain/catalog-fields';

export interface ICategory extends Document {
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

CategorySchema.index({ slug: 1, isActive: 1 });

export const Category = mongoose.model<ICategory>('Category', CategorySchema);
