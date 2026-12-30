import { useState } from 'react';
import adminApi from '../api';
import { unitLabels } from '../catalog';
import { ProductForm } from '../components/ProductForm';
import { Icon, ListPagination, ListState, PageHeading, Panel, Status } from '../components/ui';
import { usePageList } from '../hooks/useList';
import type { Product } from '../types';

const loadProductPage = (page: number) => adminApi.getProductsPage(page);

export function ProductsPage() {
  const { items, loading, error, reload, page, pages, total, setPage } = usePageList<Product>(loadProductPage);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Product | undefined>();
  return (
    <>
      <PageHeading eyebrow="CATALOG" title="Products" description="Your products, all in one place." action={<button className="button button-primary" onClick={() => { setEditing(undefined); setShowForm(true); }}><Icon name="plus" size={18} /> Add product</button>} />
      {showForm && <ProductForm key={editing?._id ?? 'new'} product={editing} onClose={() => setShowForm(false)} onSaved={reload} />}
      <Panel title="Product catalog" description="View your latest products and inventory.">
        <ListState loading={loading} error={error} empty={!items.length} icon="products" title="Your catalog starts here" description="Add your first product to start building your store." onRetry={reload} />
        {!loading && !error && items.length > 0 && <div className="table-scroll"><table><thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Min. order</th><th>Status</th><th>Actions</th></tr></thead><tbody>{items.map(product => <tr key={product._id}><td><div className="category-name">{product.images?.[0]?.url && <img className="category-image" src={product.images[0].url} alt="" />}<div><strong>{product.name}</strong><small>{product.sku || 'No SKU'}</small></div></div></td><td>{product.category?.name || 'Uncategorized'}</td><td>${Number(product.price).toFixed(2)} / {unitLabels[product.unit ?? 'piece']}</td><td>{product.stock?.quantity ?? 0} {unitLabels[product.unit ?? 'piece']}</td><td>{product.minimumQuantity ?? 1} {unitLabels[product.unit ?? 'piece']}</td><td><Status value={product.status} /></td><td><button className="button button-secondary" type="button" onClick={() => { setEditing(product); setShowForm(true); }} aria-label={`Edit ${product.name}`}>Edit</button></td></tr>)}</tbody></table></div>}
        {!error && <ListPagination page={page} pages={pages} total={total} count={items.length} loading={loading} onPage={setPage} />}
      </Panel>
    </>
  );
}
