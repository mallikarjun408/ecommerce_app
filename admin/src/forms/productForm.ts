import { allowedUnitsFor, type MeasurementUnit } from '../catalog';
import type { Category, Product, ProductInput } from '../types';

export function toProductForm(product?: Product) {
  return {
    name: product?.name ?? '', slug: product?.slug ?? '', sku: product?.sku ?? '', description: product?.description ?? '',
    price: product ? String(product.price) : '', quantity: String(product?.stock?.quantity ?? 0),
    lowStockThreshold: String(product?.stock?.lowStockThreshold ?? 10), category: product?.category?._id ?? '',
    unit: product?.unit ?? 'piece' as MeasurementUnit, minimumQuantity: String(product?.minimumQuantity ?? 1),
    orderIncrement: String(product?.orderIncrement ?? 1), imageUrl: product?.images?.[0]?.url ?? '',
  };
}

export type ProductFormValues = ReturnType<typeof toProductForm>;

export function withCategory(form: ProductFormValues, categoryId: string, categories: Category[]): ProductFormValues {
  const units = allowedUnitsFor(categories.find(category => category._id === categoryId));
  return { ...form, category: categoryId, unit: units.includes(form.unit) ? form.unit : units[0] };
}

export function toProductInput(form: ProductFormValues, product?: Product): ProductInput {
  const otherImages = product?.images?.slice(1) ?? [];
  return {
    name: form.name.trim(), slug: form.slug.trim(), sku: form.sku.trim(),
    description: form.description.trim(), price: Number(form.price),
    unit: form.unit, minimumQuantity: Number(form.minimumQuantity), orderIncrement: Number(form.orderIncrement),
    stock: {
      quantity: Number(form.quantity), lowStockThreshold: Number(form.lowStockThreshold),
      trackInventory: product?.stock?.trackInventory ?? true, allowBackorder: product?.stock?.allowBackorder ?? false,
    },
    images: form.imageUrl.trim()
      ? [{ ...product?.images?.[0], url: form.imageUrl.trim(), isPrimary: true }, ...otherImages]
      : otherImages,
    category: form.category || null,
  };
}
