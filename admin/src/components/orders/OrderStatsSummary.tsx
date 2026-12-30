import type { OrderStats } from '../../types';

export function OrderStatsSummary({ stats }: { stats: OrderStats }) {
  return <div className="stats-grid"><div><span>Total orders</span><strong>{stats.totalOrders}</strong></div><div><span>Delivered</span><strong>{stats.deliveredOrders}</strong></div><div><span>Pending payments</span><strong>{stats.pendingPayments}</strong></div><div><span>Delivered revenue</span><strong>${Number(stats.revenue).toFixed(2)}</strong></div></div>;
}
