import { useState } from 'react';
import { OrderSearch } from '../components/orders/OrderSearch';
import { OrderStatsSummary } from '../components/orders/OrderStatsSummary';
import { OrderTable } from '../components/orders/OrderTable';
import { Icon, ListState, PageHeading, Panel } from '../components/ui';
import { useOrders } from '../hooks/useOrders';
import { useOrderStats } from '../hooks/useOrderStats';

export function OrdersPage() {
  const [actionError, setActionError] = useState<string | null>(null);
  const stats = useOrderStats(setActionError);
  const { orders, loading, error, reload, query, search, updating, updateStatus, updatePaymentStatus } =
    useOrders({ onError: setActionError, onChanged: stats.reset });

  return (
    <>
      <PageHeading eyebrow="SALES" title="Orders" description="Stay on top of every order." action={<button className="button button-secondary" onClick={stats.toggle} disabled={stats.loading}>{stats.visible ? 'Hide order stats' : 'View order stats'} <Icon name="arrow" size={16} /></button>} />
      {actionError && <div className="alert" role="alert">{actionError}</div>}
      {stats.visible && stats.loading && <div className="state compact" role="status"><span className="spinner" /> Loading order statistics...</div>}
      {stats.visible && stats.stats && !stats.loading && <OrderStatsSummary stats={stats.stats} />}
      <Panel title="Recent orders" description="Review and update your latest orders.">
        <OrderSearch onSearch={search} />
        <ListState loading={loading} error={error} empty={!orders.length} icon="orders" title={query ? 'No matching orders' : 'No orders yet'} description={query ? 'Try another order number or city.' : "When customers place orders, you'll see them here."} onRetry={reload} />
        {!loading && !error && orders.length > 0 && <OrderTable orders={orders} updating={updating} onStatusChange={updateStatus} onPaymentStatusChange={updatePaymentStatus} />}
        {!loading && !error && <div className="panel-footer">Showing {orders.length} of up to 20 orders</div>}
      </Panel>
    </>
  );
}
