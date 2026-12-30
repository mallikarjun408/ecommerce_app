import { useState } from 'react';
import { catalogService } from '../api';
import { allowedUnitsFor, unitLabels, type MeasurementUnit } from '../catalog';
import { toProductForm, toProductInput, withCategory } from '../forms/productForm';
import { useList } from '../hooks/useList';
import { useSubmit } from '../hooks/useSubmit';
import type { Category, Product } from '../types';
import { FormPanel } from './FormPanel';

const loadAllCategories = () => catalogService.getAllCategories();

export function ProductForm({ product, onClose, onSaved }: { product?: Product; onClose: () => void; onSaved: () => Promise<void> }) {
  const categories = useList<Category>(loadAllCategories);
  const [form, setForm] = useState(() => toProductForm(product));
  const { saving, error, submit } = useSubmit();
  const allowedUnits = allowedUnitsFor(categories.items.find(category => category._id === form.category));
  const quantityStep = form.unit === 'piece' ? '1' : '0.001';

  const save = () => submit(async () => {
    await catalogService.saveProduct(toProductInput(form, product), product?._id);
    onClose();
    await onSaved();
  });

  return (
    <FormPanel title={product ? 'Edit product' : 'Add a product'} description="Set the unit, ordering rules, stock, and image for this item." closeLabel="Close product form" submitLabel={product ? 'Save product' : 'Create product'} saving={saving} error={error} onClose={onClose} onSubmit={save}>
      <label>Product name<input required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="e.g. Everyday tote" /></label>
      <label>Slug<input required value={form.slug} onChange={e => setForm({ ...form, slug: e.target.value })} placeholder="everyday-tote" /></label>
      <label>SKU<input required value={form.sku} onChange={e => setForm({ ...form, sku: e.target.value })} placeholder="e.g. TOTE-001" /></label>
      <label>Category <span className="optional">Optional</span><select value={form.category} onChange={e => setForm(withCategory(form, e.target.value, categories.items))}><option value="">No category</option>{categories.items.map(category => <option key={category._id} value={category._id}>{category.name}</option>)}</select>{categories.loading && <small>Loading categories...</small>}{categories.error && <small className="field-error">Categories unavailable: {categories.error}</small>}</label>
      <label>Sold by<select value={form.unit} onChange={e => setForm({ ...form, unit: e.target.value as MeasurementUnit })}>{allowedUnits.map(unit => <option key={unit} value={unit}>{unitLabels[unit]}</option>)}</select><small>Available units depend on the selected category.</small></label>
      <label>Price (USD per {unitLabels[form.unit]})<input required type="number" min="0" step="0.01" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} placeholder="0.00" /></label>
      <label>Stock ({unitLabels[form.unit]})<input required type="number" min="0" step={quantityStep} value={form.quantity} onChange={e => setForm({ ...form, quantity: e.target.value })} /></label>
      <label>Minimum order ({unitLabels[form.unit]})<input required type="number" min={quantityStep} step={quantityStep} value={form.minimumQuantity} onChange={e => setForm({ ...form, minimumQuantity: e.target.value })} /><small>Smallest amount a customer can add.</small></label>
      <label>Order increment ({unitLabels[form.unit]})<input required type="number" min={quantityStep} step={quantityStep} value={form.orderIncrement} onChange={e => setForm({ ...form, orderIncrement: e.target.value })} /><small>Amount added or removed after the minimum.</small></label>
      <label>Low-stock threshold ({unitLabels[form.unit]})<input required type="number" min="0" step={quantityStep} value={form.lowStockThreshold} onChange={e => setForm({ ...form, lowStockThreshold: e.target.value })} /></label>
      <label className="form-wide">Primary product image URL <span className="optional">Optional</span><input type="url" value={form.imageUrl} onChange={e => setForm({ ...form, imageUrl: e.target.value })} placeholder="https://example.com/product.jpg" /><small>Use a direct image URL. File uploads will be added with storage integration.</small></label>
      <label className="form-wide">Description<textarea required rows={3} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Describe this product" /></label>
    </FormPanel>
  );
}
