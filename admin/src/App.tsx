import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import adminApi from './api';

type Category = { _id: string; name: string; slug: string; isActive: boolean };
type Product = {
  _id: string;
  name: string;
  sku: string;
  price: number;
  status: string;
  category?: { name: string } | null;
  stock?: { quantity?: number };
};
type Customer = { _id: string; firstName: string; lastName: string; email: string; role: string; status: string };
type Order = {
  _id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  total: number;
  createdAt: string;
  user?: { firstName: string; lastName: string } | null;
};
type OrderStats = {
  totalOrders: number;
  deliveredOrders: number;
  cancelledOrders: number;
  pendingPayments: number;
  revenue: number;
};

const navigation = [
  { path: '/products', label: 'Products', icon: 'products', description: 'Manage your catalog and inventory.' },
  { path: '/categories', label: 'Categories', icon: 'categories', description: 'Organize your products for easy browsing.' },
  { path: '/users', label: 'Customers', icon: 'users', description: 'View customer accounts and access.' },
  { path: '/orders', label: 'Orders', icon: 'orders', description: 'Track and update customer orders.' },
] as const;

function Icon({ name, size = 20 }: { name: string; size?: number }) {
  const paths: Record<string, ReactNode> = {
    products: <><path d="M4 7 12 3l8 4-8 4-8-4Z" /><path d="M4 7v10l8 4 8-4V7M12 11v10" /></>,
    categories: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>,
    users: <><circle cx="9" cy="8" r="3" /><path d="M3 20v-1a6 6 0 0 1 12 0v1M16 5a3 3 0 0 1 0 6M18 14a5 5 0 0 1 3 5v1" /></>,
    orders: <><path d="M5 4h14v16l-3-2-4 2-4-2-3 2V4Z" /><path d="M9 8h6M9 12h6" /></>,
    plus: <path d="M12 5v14M5 12h14" />,
    arrow: <path d="M5 12h14M14 7l5 5-5 5" />,
    check: <path d="m5 12 4 4L19 6" />,
    close: <path d="M6 6l12 12M18 6 6 18" />,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}

const loadProducts = () => adminApi.getProducts({ page: 1, limit: 20 });
const loadCategories = () => adminApi.getCategories({ page: 1, limit: 20 });
const loadUsers = () => adminApi.getUsers({ page: 1, limit: 20 });
const loadOrders = () => adminApi.getOrders({ page: 1, limit: 20 });

function useList<T>(loader: () => Promise<unknown>) {
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await loader();
      if (!Array.isArray(data)) throw new Error('The server returned an unexpected response.');
      setItems(data);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [loader]);

  useEffect(() => { void reload(); }, [reload]);
  return { items, loading, error, reload };
}

function PageHeading({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: ReactNode }) {
  return (
    <div className="page-heading">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action}
    </div>
  );
}

function Panel({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <section className="panel">
      <div className="panel-heading"><div><h2>{title}</h2><p>{description}</p></div><span className="panel-tag">LIVE DATA</span></div>
      {children}
    </section>
  );
}

function ListState({ loading, error, empty, icon, title, description, onRetry }: {
  loading: boolean; error: string | null; empty: boolean; icon: string; title: string; description: string; onRetry: () => void;
}) {
  if (loading) return <div className="state" role="status"><span className="spinner" /> Loading data...</div>;
  if (error) return <div className="state" role="alert"><div className="state-icon error-icon">!</div><h3>Couldn't load this list</h3><p>{error}</p><button className="button button-secondary" onClick={onRetry}>Try again</button></div>;
  if (empty) return <div className="state"><div className="state-icon"><Icon name={icon} size={25} /></div><h3>{title}</h3><p>{description}</p></div>;
  return null;
}

function Status({ value }: { value?: string }) {
  const label = value || 'unknown';
  return <span className={`status status-${label.toLowerCase()}`}><span />{label.replace(/[-_]/g, ' ')}</span>;
}

function ProductForm({ onClose, onSaved }: { onClose: () => void; onSaved: () => Promise<void> }) {
  const categories = useList<Category>(loadCategories);
  const [form, setForm] = useState({ name: '', slug: '', sku: '', description: '', price: '', quantity: '0', category: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await adminApi.createProduct({
        name: form.name.trim(), slug: form.slug.trim(), sku: form.sku.trim(),
        description: form.description.trim(), price: Number(form.price),
        stock: { quantity: Number(form.quantity) },
        ...(form.category ? { category: form.category } : {}),
      });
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
      <div className="form-heading"><div><h3>Add a product</h3><p>Fill in the basics to create a catalog item.</p></div><button type="button" className="icon-button" aria-label="Close product form" onClick={onClose} disabled={saving}><Icon name="close" /></button></div>
      {error && <div className="alert" role="alert">{error}</div>}
      <div className="form-grid">
        <label>Product name<input required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="e.g. Everyday tote" /></label>
        <label>Slug<input required value={form.slug} onChange={e => setForm({ ...form, slug: e.target.value })} placeholder="everyday-tote" /></label>
        <label>SKU<input required value={form.sku} onChange={e => setForm({ ...form, sku: e.target.value })} placeholder="e.g. TOTE-001" /></label>
        <label>Category <span className="optional">Optional</span><select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}><option value="">No category</option>{categories.items.map(category => <option key={category._id} value={category._id}>{category.name}</option>)}</select>{categories.loading && <small>Loading categories...</small>}{categories.error && <small className="field-error">Categories unavailable: {categories.error}</small>}<small>Showing up to 20 categories.</small></label>
        <label>Price (USD)<input required type="number" min="0" step="0.01" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} placeholder="0.00" /></label>
        <label>Stock quantity<input required type="number" min="0" step="1" value={form.quantity} onChange={e => setForm({ ...form, quantity: e.target.value })} /></label>
        <label className="form-wide">Description<textarea required rows={3} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Describe this product" /></label>
      </div>
      <div className="form-actions"><button type="button" className="button button-secondary" onClick={onClose} disabled={saving}>Cancel</button><button className="button button-primary" disabled={saving}>{saving ? 'Saving...' : 'Create product'}</button></div>
    </form>
  );
}

function CategoryForm({ onClose, onSaved }: { onClose: () => void; onSaved: () => Promise<void> }) {
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await adminApi.createCategory({ name: name.trim(), slug: slug.trim() });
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
      <div className="form-heading"><div><h3>Add a category</h3><p>Create a group for your products.</p></div><button type="button" className="icon-button" aria-label="Close category form" onClick={onClose} disabled={saving}><Icon name="close" /></button></div>
      {error && <div className="alert" role="alert">{error}</div>}
      <div className="form-grid"><label>Category name<input required value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Accessories" /></label><label>Slug<input required value={slug} onChange={e => setSlug(e.target.value)} placeholder="e.g. accessories" /></label></div>
      <div className="form-actions"><button type="button" className="button button-secondary" onClick={onClose} disabled={saving}>Cancel</button><button className="button button-primary" disabled={saving}>{saving ? 'Saving...' : 'Create category'}</button></div>
    </form>
  );
}

function ProductsPage() {
  const { items, loading, error, reload } = useList<Product>(loadProducts);
  const [showForm, setShowForm] = useState(false);
  return (
    <>
      <PageHeading eyebrow="CATALOG" title="Products" description="Your products, all in one place." action={<button className="button button-primary" onClick={() => setShowForm(true)}><Icon name="plus" size={18} /> Add product</button>} />
      {showForm && <ProductForm onClose={() => setShowForm(false)} onSaved={reload} />}
      <Panel title="Product catalog" description="View your latest products and inventory.">
        <ListState loading={loading} error={error} empty={!items.length} icon="products" title="Your catalog starts here" description="Add your first product to start building your store." onRetry={reload} />
        {!loading && !error && items.length > 0 && <div className="table-scroll"><table><thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th></tr></thead><tbody>{items.map(product => <tr key={product._id}><td><strong>{product.name}</strong><small>{product.sku || 'No SKU'}</small></td><td>{product.category?.name || 'Uncategorized'}</td><td>${Number(product.price).toFixed(2)}</td><td>{product.stock?.quantity ?? 0}</td><td><Status value={product.status} /></td></tr>)}</tbody></table></div>}
        {!loading && !error && <div className="panel-footer">Showing {items.length} of up to 20 products</div>}
      </Panel>
    </>
  );
}

function CategoriesPage() {
  const { items, loading, error, reload } = useList<Category>(loadCategories);
  const [showForm, setShowForm] = useState(false);
  return (
    <>
      <PageHeading eyebrow="CATALOG" title="Categories" description="A little organization goes a long way." action={<button className="button button-primary" onClick={() => setShowForm(true)}><Icon name="plus" size={18} /> Add category</button>} />
      {showForm && <CategoryForm onClose={() => setShowForm(false)} onSaved={reload} />}
      <Panel title="All categories" description="Keep your catalog organized and easy to explore.">
        <ListState loading={loading} error={error} empty={!items.length} icon="categories" title="No categories yet" description="Create a category to start organizing your products." onRetry={reload} />
        {!loading && !error && items.length > 0 && <div className="table-scroll"><table><thead><tr><th>Category</th><th>Slug</th><th>Status</th></tr></thead><tbody>{items.map(category => <tr key={category._id}><td><strong>{category.name}</strong></td><td>{category.slug}</td><td><Status value={category.isActive ? 'active' : 'inactive'} /></td></tr>)}</tbody></table></div>}
        {!loading && !error && <div className="panel-footer">Showing {items.length} of up to 20 categories</div>}
      </Panel>
    </>
  );
}

function UsersPage() {
  const { items, loading, error, reload } = useList<Customer>(loadUsers);
  return (
    <>
      <PageHeading eyebrow="AUDIENCE" title="Customers" description="Get to know the people behind your orders." />
      <Panel title="Customer accounts" description="View the latest customer and admin accounts.">
        <ListState loading={loading} error={error} empty={!items.length} icon="users" title="No accounts yet" description="Customer accounts will appear here when available." onRetry={reload} />
        {!loading && !error && items.length > 0 && <div className="table-scroll"><table><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th></tr></thead><tbody>{items.map(user => <tr key={user._id}><td><strong>{user.firstName} {user.lastName}</strong></td><td>{user.email}</td><td className="capitalize">{user.role}</td><td><Status value={user.status} /></td></tr>)}</tbody></table></div>}
        {!loading && !error && <div className="panel-footer">Showing {items.length} of up to 20 accounts</div>}
      </Panel>
      <p className="page-note">Account creation is not available in this panel yet.</p>
    </>
  );
}

function OrdersPage() {
  const { items, loading, error, reload } = useList<Order>(loadOrders);
  const [updating, setUpdating] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [stats, setStats] = useState<OrderStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(false);
  const [statsVisible, setStatsVisible] = useState(false);

  async function updateStatus(orderId: string, status: string) {
    setUpdating(orderId);
    setActionError(null);
    try {
      await adminApi.updateOrderStatus(orderId, status);
      await reload();
      setStats(null);
      setStatsVisible(false);
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setUpdating(null);
    }
  }

  async function showStats() {
    if (statsVisible) { setStatsVisible(false); return; }
    setStatsVisible(true);
    setStatsLoading(true);
    setActionError(null);
    try {
      setStats(await adminApi.getOrderStats());
    } catch (err) {
      setActionError(errorMessage(err));
      setStatsVisible(false);
    } finally {
      setStatsLoading(false);
    }
  }

  return (
    <>
      <PageHeading eyebrow="SALES" title="Orders" description="Stay on top of every order." action={<button className="button button-secondary" onClick={showStats} disabled={statsLoading}>{statsVisible ? 'Hide order stats' : 'View order stats'} <Icon name="arrow" size={16} /></button>} />
      {actionError && <div className="alert" role="alert">{actionError}</div>}
      {statsVisible && statsLoading && <div className="state compact" role="status"><span className="spinner" /> Loading order statistics...</div>}
      {statsVisible && stats && !statsLoading && <div className="stats-grid"><div><span>Total orders</span><strong>{stats.totalOrders}</strong></div><div><span>Delivered</span><strong>{stats.deliveredOrders}</strong></div><div><span>Pending payments</span><strong>{stats.pendingPayments}</strong></div><div><span>Delivered revenue</span><strong>${Number(stats.revenue).toFixed(2)}</strong></div></div>}
      <Panel title="Recent orders" description="Review and update your latest orders.">
        <ListState loading={loading} error={error} empty={!items.length} icon="orders" title="No orders yet" description="When customers place orders, you'll see them here." onRetry={reload} />
        {!loading && !error && items.length > 0 && <div className="table-scroll"><table><thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Payment</th><th>Order status</th></tr></thead><tbody>{items.map(order => <tr key={order._id}><td><strong>#{order.orderNumber}</strong><small>{order.createdAt ? new Date(order.createdAt).toLocaleDateString() : ''}</small></td><td>{order.user ? `${order.user.firstName} ${order.user.lastName}` : 'Guest'}</td><td>${Number(order.total).toFixed(2)}</td><td><Status value={order.paymentStatus} /></td><td><select className="status-select" aria-label={`Status for order ${order.orderNumber}`} value={order.status} disabled={updating === order._id} onChange={e => void updateStatus(order._id, e.target.value)}>{['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'returned'].map(status => <option key={status} value={status}>{status}</option>)}</select></td></tr>)}</tbody></table></div>}
        {!loading && !error && <div className="panel-footer">Showing {items.length} of up to 20 orders</div>}
      </Panel>
    </>
  );
}

export function App() {
  const location = useLocation();
  const current = navigation.find(item => item.path === location.pathname);
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <NavLink to="/products" className="brand" aria-label="Commerce admin home"><span className="brand-mark"><Icon name="products" size={21} /></span><span>Commerce<span className="brand-accent">.</span><small>ADMIN WORKSPACE</small></span></NavLink>
        <div className="sidebar-label">WORKSPACE</div>
        <nav className="navigation" aria-label="Main navigation">
          {navigation.map(item => <NavLink key={item.path} to={item.path} aria-label={item.label} title={item.label} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}><Icon name={item.icon} size={19} /><span>{item.label}</span><Icon name="arrow" size={15} /></NavLink>)}
        </nav>
        <div className="sidebar-bottom"><div className="workspace-icon">C</div><div><strong>Store workspace</strong><small>Admin panel</small></div><span className="workspace-dot" /></div>
      </aside>
      <div className="main-layout">
        <header className="topbar"><div className="breadcrumb"><span>Workspace</span><span>/</span><strong>{current?.label || 'Products'}</strong></div><div className="topbar-right"><span className="workspace-badge"><span /> STORE WORKSPACE</span><span className="avatar" aria-label="Admin workspace">A</span></div></header>
        <main className="main-content"><Routes><Route path="/" element={<Navigate to="/products" replace />} /><Route path="/products" element={<ProductsPage />} /><Route path="/categories" element={<CategoriesPage />} /><Route path="/users" element={<UsersPage />} /><Route path="/orders" element={<OrdersPage />} /></Routes><footer className="app-footer"><span>Commerce admin</span><span>Made for your everyday work <Icon name="check" size={14} /></span></footer></main>
      </div>
    </div>
  );
}
