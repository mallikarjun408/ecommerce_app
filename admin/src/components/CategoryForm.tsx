import { useState, type FormEvent } from 'react';
import adminApi from '../api';
import { unitLabels, units, type MeasurementUnit } from '../catalog';
import { errorMessage } from '../errors';
import type { Category } from '../types';
import { Icon } from './ui';

export function CategoryForm({ category, onClose, onSaved }: { category?: Category; onClose: () => void; onSaved: () => Promise<void> }) {
  const [name, setName] = useState(category?.name ?? '');
  const [slug, setSlug] = useState(category?.slug ?? '');
  const [allowedUnits, setAllowedUnits] = useState<MeasurementUnit[]>(category?.allowedUnits?.length ? category.allowedUnits : ['piece']);
  const [imageUrl, setImageUrl] = useState(category?.imageUrl ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      if (!allowedUnits.length) throw new Error('Select at least one measurement unit.');
      const data = { name: name.trim(), slug: slug.trim(), allowedUnits, imageUrl: imageUrl.trim() };
      if (category) await adminApi.updateCategory(category._id, data);
      else await adminApi.createCategory(data);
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
      <div className="form-heading"><div><h3>{category ? 'Edit category' : 'Add a category'}</h3><p>Choose the units available to products in this group.</p></div><button type="button" className="icon-button" aria-label="Close category form" onClick={onClose} disabled={saving}><Icon name="close" /></button></div>
      {error && <div className="alert" role="alert">{error}</div>}
      <div className="form-grid">
        <label>Category name<input required value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Vegetables" /></label>
        <label>Slug<input required value={slug} onChange={e => setSlug(e.target.value)} placeholder="e.g. vegetables" /></label>
        <fieldset className="form-wide unit-options"><legend>Allowed measurement units</legend><p>Products in this category can use any selected unit.</p><div>{units.map(unit => <label key={unit}><input type="checkbox" checked={allowedUnits.includes(unit)} onChange={e => setAllowedUnits(e.target.checked ? [...allowedUnits, unit] : allowedUnits.filter(value => value !== unit))} />{unitLabels[unit]}</label>)}</div></fieldset>
        <label className="form-wide">Category image URL <span className="optional">Optional</span><input type="url" value={imageUrl} onChange={e => setImageUrl(e.target.value)} placeholder="https://example.com/category.jpg" /><small>Use a direct image URL. File uploads will be added with storage integration.</small></label>
      </div>
      <div className="form-actions"><button type="button" className="button button-secondary" onClick={onClose} disabled={saving}>Cancel</button><button className="button button-primary" disabled={saving}>{saving ? 'Saving...' : category ? 'Save category' : 'Create category'}</button></div>
    </form>
  );
}
