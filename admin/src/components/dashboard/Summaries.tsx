import { money } from '../../format';
import type { DashboardData } from '../../types';

function Metric({ label, value, note }: { label: string; value: string | number; note: string }) {
  return <div className="dashboard-metric"><span>{label}</span><strong>{value}</strong><small>{note}</small></div>;
}

export function InventorySummary({ inventory }: { inventory: DashboardData['inventory'] }) {
  return (
    <>
      <div className="dashboard-section-heading"><div><h2>Inventory</h2><p>Current stock across all products, independent of the sales period.</p></div><span className="panel-tag">LIVE DATA</span></div>
      <div className="dashboard-metrics">
        <Metric label="Total products" value={inventory.totalProducts} note={`${inventory.activeProducts} active`} />
        <Metric label="Available" value={inventory.availableProducts} note="Active products customers can add" />
        <Metric label="Unavailable" value={inventory.unavailableProducts} note="Active products below minimum stock" />
        <Metric label="Low stock" value={inventory.lowStockProducts} note="At or below their stock threshold" />
      </div>
    </>
  );
}

export function SalesSummary({ sales, filtered }: { sales: DashboardData['sales']; filtered: boolean }) {
  return (
    <>
      <div className="dashboard-section-heading"><div><h2>Sales</h2><p>Delivered order totals; payment status is not considered.</p></div><span className="panel-tag">{filtered ? 'FILTERED' : 'ALL TIME'}</span></div>
      <div className="dashboard-metrics">
        <Metric label="Delivered sales" value={money(sales.deliveredRevenue)} note="Gross delivered order totals" />
        <Metric label="Delivered orders" value={sales.deliveredOrders} note="In the selected period" />
        <Metric label="All orders" value={sales.totalOrders} note="All statuses in the period" />
        <Metric label="Average order" value={money(sales.averageOrderValue)} note="Per delivered order" />
      </div>
    </>
  );
}
