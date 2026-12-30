import { useState, type FormEvent } from 'react';
import adminApi from '../api';
import { unitLabels, units, type MeasurementUnit } from '../catalog';
import { errorMessage } from '../errors';
import { useList } from '../hooks/useList';
import type { Category, Product } from '../types';
import { Icon } from './ui';

const loadAllCategories = () => adminApi.getAllCategories();

export function ProductForm({ product, onClose, onSaved }: { product?: Product; onClose: () => void; onSaved: () => Promise<void> }) {
  const categories = useList<Category>(loadAllCategories);
  const [form, setForm] = useState({
    name: product?.name ?? '', slug: product?.slug ?? '', sku: product?.sku ?? '', description: product?.description ?? '',
    price: product ? String(product.price) : '', quantity: String(product?.stock?.quantity ?? 0),
    lowStockThreshold: String(product?.stock?.lowStockThreshold ?? 10), category: product?.category?._id ?? '',
    unit: product?.unit ?? 'piece' as MeasurementUnit, minimumQuantity: String(product?.minimumQuantity ?? 1),
    orderIncrement: String(product?.orderIncrement ?? 1), imageUrl: product?.images?.[0]?.url ?? '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const selectedCategory = categories.items.find(category => category._id === form.category);
  const allowedUnits = selectedCategory ? (selectedCategory.allowedUnits?.length ? selectedCategory.allowedUnits : ['piece' as const]) : units;
  const quantityStep = form.unit === 'piece' ? '1' : '0.001';

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const otherImages = product?.images?.slice(1) ?? [];
      const images = form.imageUrl.trim()
        ? [{ ...product?.images?.[0], url: form.imageUrl.trim(), isPrimary: true }, ...otherImages]
        : otherImages;
      const data = {
        name: form.name.trim(), slug: form.slug.trim(), sku: form.sku.trim(),
        description: form.description.trim(), price: Number(form.price),
        unit: form.unit, minimumQuantity: Number(form.minimumQuantity), orderIncrement: Number(form.orderIncrement),
        stock: { quantity: Number(form.quantity), lowStockThreshold: Number(form.lowStockThreshold),
          trackInventory: product?.stock?.trackInventory ?? true, allowBackorder: product?.stock?.allowBackorder ?? false },
        images,
        category: form.category || null,
      };
      if (product) await adminApi.updateProduct(product._id, data);
      else await adminApi.createProduct(data);
      onClose();
      await onSaved();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="form-panel" onSubmit={submit}>
      <div className="form-heading"><div><h3>{product ? 'Edit product' : 'Add a product'}</h3><p>Set the unit, ordering rules, stock, and image for this item.</p></div><button type="button" className="icon-button" aria-label="Close product form" onClick={onClose} disabled={saving}><Icon name="close" /></button></div>
      {error && <div className="alert" role="alert">{error}</div>}
      <div className="form-grid">
        <label>Product name<input required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="e.g. Everyday tote" /></label>
        <label>Slug<input required value={form.slug} onChange={e => setForm({ ...form, slug: e.target.value })} placeholder="everyday-tote" /></label>
        <label>SKU<input required value={form.sku} onChange={e => setForm({ ...form, sku: e.target.value })} placeholder="e.g. TOTE-001" /></label>
        <label>Category <span className="optional">Optional</span><select value={form.category} onChange={e => {
          const category = categories.items.find(item => item._id === e.target.value);
          const options = category ? (category.allowedUnits?.length ? category.allowedUnits : ['piece' as const]) : units;
          setForm({ ...form, category: e.target.value, unit: options.includes(form.unit) ? form.unit : options[0] });
        }}><option value="">No category</option>{categories.items.map(category => <option key={category._id} value={category._id}>{category.name}</option>)}</select>{categories.loading && <small>Loading categories...</small>}{categories.error && <small className="field-error">Categories unavailable: {categories.error}</small>}</label>
        <label>Sold by<select value={form.unit} onChange={e => setForm({ ...form, unit: e.target.value as MeasurementUnit })}>{allowedUnits.map(unit => <option key={unit} value={unit}>{unitLabels[unit]}</option>)}</select><small>Available units depend on the selected category.</small></label>
        <label>Price (USD per {unitLabels[form.unit]})<input required type="number" min="0" step="0.01" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} placeholder="0.00" /></label>
        <label>Stock ({unitLabels[form.unit]})<input required type="number" min="0" step={quantityStep} value={form.quantity} onChange={e => setForm({ ...form, quantity: e.target.value })} /></label>
        <label>Minimum order ({unitLabels[form.unit]})<input required type="number" min={quantityStep} step={quantityStep} value={form.minimumQuantity} onChange={e => setForm({ ...form, minimumQuantity: e.target.value })} /><small>Smallest amount a customer can add.</small></label>
        <label>Order increment ({unitLabels[form.unit]})<input required type="number" min={quantityStep} step={quantityStep} value={form.orderIncrement} onChange={e => setForm({ ...form, orderIncrement: e.target.value })} /><small>Amount added or removed after the minimum.</small></label>
        <label>Low-stock threshold ({unitLabels[form.unit]})<input required type="number" min="0" step={quantityStep} value={form.lowStockThreshold} onChange={e => setForm({ ...form, lowStockThreshold: e.target.value })} /></label>
        <label className="form-wide">Primary product image URL <span className="optional">Optional</span><input type="url" value={form.imageUrl} onChange={e => setForm({ ...form, imageUrl: e.target.value })} placeholder="https://example.com/product.jpg" /><small>Use a direct image URL. File uploads will be added with storage integration.</small></label>
        <label className="form-wide">Description<textarea required rows={3} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Describe this product" /></label>
      </div>
      <div className="form-actions"><button type="button" className="button button-secondary" onClick={onClose} disabled={saving}>Cancel</button><button className="button button-primary" disabled={saving}>{saving ? 'Saving...' : product ? 'Save product' : 'Create product'}</button></div>
    </form>
  );
}
