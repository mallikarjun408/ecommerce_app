import { useState } from 'react';
import { catalogService } from '../api';
import { unitLabels, units, type MeasurementUnit } from '../catalog';
import { useSubmit } from '../hooks/useSubmit';
import type { Category } from '../types';
import { FormPanel } from './FormPanel';

export function CategoryForm({ category, onClose, onSaved }: { category?: Category; onClose: () => void; onSaved: () => Promise<void> }) {
  const [name, setName] = useState(category?.name ?? '');
  const [slug, setSlug] = useState(category?.slug ?? '');
  const [allowedUnits, setAllowedUnits] = useState<MeasurementUnit[]>(category?.allowedUnits?.length ? category.allowedUnits : ['piece']);
  const [imageUrl, setImageUrl] = useState(category?.imageUrl ?? '');
  const { saving, error, submit } = useSubmit();

  const save = () => submit(async () => {
    if (!allowedUnits.length) throw new Error('Select at least one measurement unit.');
    await catalogService.saveCategory({ name: name.trim(), slug: slug.trim(), allowedUnits, imageUrl: imageUrl.trim() }, category?._id);
    onClose();
    await onSaved();
  });

  return (
    <FormPanel title={category ? 'Edit category' : 'Add a category'} description="Choose the units available to products in this group." closeLabel="Close category form" submitLabel={category ? 'Save category' : 'Create category'} saving={saving} error={error} onClose={onClose} onSubmit={save}>
      <label>Category name<input required value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Vegetables" /></label>
      <label>Slug<input required value={slug} onChange={e => setSlug(e.target.value)} placeholder="e.g. vegetables" /></label>
      <fieldset className="form-wide unit-options"><legend>Allowed measurement units</legend><p>Products in this category can use any selected unit.</p><div>{units.map(unit => <label key={unit}><input type="checkbox" checked={allowedUnits.includes(unit)} onChange={e => setAllowedUnits(e.target.checked ? [...allowedUnits, unit] : allowedUnits.filter(value => value !== unit))} />{unitLabels[unit]}</label>)}</div></fieldset>
      <label className="form-wide">Category image URL <span className="optional">Optional</span><input type="url" value={imageUrl} onChange={e => setImageUrl(e.target.value)} placeholder="https://example.com/category.jpg" /><small>Use a direct image URL. File uploads will be added with storage integration.</small></label>
    </FormPanel>
  );
}
