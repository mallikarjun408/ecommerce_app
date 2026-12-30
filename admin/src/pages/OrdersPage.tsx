import { useCallback, useState } from 'react';
import adminApi from '../api';
import { Icon, ListState, PageHeading, Panel } from '../components/ui';
import { errorMessage } from '../errors';
import { useList } from '../hooks/useList';
import type { Order, OrderStats } from '../types';

export function OrdersPage() {
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const loadOrders = useCallback(() => adminApi.getOrders({ page: 1, limit: 20, search: query }), [query]);
  const { items, loading, error, reload } = useList<Order>(loadOrders);
  const [updating, setUpdating] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [stats, setStats] = useState<OrderStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(false);
  const [statsVisible, setStatsVisible] = useState(false);

  async function updateOrder(orderId: string, update: () => Promise<unknown>) {
    setUpdating(orderId);
    setActionError(null);
    try {
      await update();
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
        <form className="order-search" onSubmit={event => { event.preventDefault(); if (query === search.trim()) void reload(); else setQuery(search.trim()); }}>
          <label htmlFor="order-search">Find by order number or city</label>
          <div><input id="order-search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Order number" /><button className="button button-secondary" type="submit">Search</button></div>
        </form>
        <ListState loading={loading} error={error} empty={!items.length} icon="orders" title={query ? 'No matching orders' : 'No orders yet'} description={query ? 'Try another order number or city.' : "When customers place orders, you'll see them here."} onRetry={reload} />
        {!loading && !error && items.length > 0 && <div className="table-scroll"><table><thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Payment</th><th>Order status</th></tr></thead><tbody>{items.map(order => <tr key={order._id}><td><strong>#{order.orderNumber}</strong><small>{order.createdAt ? new Date(order.createdAt).toLocaleDateString() : ''}</small><details><summary>Order details</summary>{order.items?.map((item, index) => <small key={`${item.productName}-${index}`}>{item.productName}: {item.quantity} {item.unit} · ${Number(item.total).toFixed(2)}</small>)}{order.shippingAddress && <small>Deliver to: {[order.shippingAddress.recipientName, order.shippingAddress.phone, order.shippingAddress.street, order.shippingAddress.city, order.shippingAddress.state, order.shippingAddress.postalCode, order.shippingAddress.country].filter(Boolean).join(', ')}</small>}</details></td><td>{order.user ? `${order.user.firstName} ${order.user.lastName}` : order.customerEmail || order.customerPhone || order.shippingAddress?.recipientName || 'Guest'}</td><td>${Number(order.total).toFixed(2)}</td><td><select className="status-select" aria-label={`Payment status for order ${order.orderNumber}`} value={order.paymentStatus} disabled={updating === order._id} onChange={e => { const value = e.target.value; void updateOrder(order._id, () => adminApi.updatePaymentStatus(order._id, value)); }}>{['pending', 'paid', 'failed', 'refunded'].map(status => <option key={status} value={status}>{status}</option>)}</select></td><td><select className="status-select" aria-label={`Status for order ${order.orderNumber}`} value={order.status} disabled={updating === order._id} onChange={e => { const value = e.target.value; void updateOrder(order._id, () => adminApi.updateOrderStatus(order._id, value)); }}>{['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'returned'].map(status => <option key={status} value={status}>{status}</option>)}</select></td></tr>)}</tbody></table></div>}
        {!loading && !error && <div className="panel-footer">Showing {items.length} of up to 20 orders</div>}
      </Panel>
    </>
  );
}
