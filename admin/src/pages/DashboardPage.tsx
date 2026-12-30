import { SalesHistoryPanel } from '../components/dashboard/SalesHistoryPanel';
import { SalesPeriodFilter } from '../components/dashboard/SalesPeriodFilter';
import { StockAlertsPanel } from '../components/dashboard/StockAlertsPanel';
import { StockOverview } from '../components/dashboard/StockOverview';
import { InventorySummary, SalesSummary } from '../components/dashboard/Summaries';
import { useDashboard } from '../hooks/useDashboard';

export function DashboardPage() {
  const { data, loading, error, reload, period, setPeriod, stockPage, setStockPage } = useDashboard();
  return (
    <>
      <div className="page-heading"><div><div className="eyebrow">STORE OVERVIEW</div><h1>Dashboard</h1><p>Your inventory and sales at a glance.</p></div></div>
      <SalesPeriodFilter onApply={setPeriod} />
      {loading && <div className="state" role="status"><span className="spinner" /> Loading dashboard...</div>}
      {!loading && error && <div className="state" role="alert"><div className="state-icon error-icon">!</div><h3>Couldn't load dashboard</h3><p>{error}</p><button className="button button-secondary" onClick={() => void reload()}>Try again</button></div>}
      {!loading && !error && data && <>
        <InventorySummary inventory={data.inventory} />
        <SalesSummary sales={data.sales} filtered={!!(period.start || period.end)} />
        <div className="dashboard-panels">
          <SalesHistoryPanel history={data.sales.history} />
          <StockAlertsPanel alerts={data.inventory.alerts} total={data.inventory.attentionProducts} />
        </div>
        <StockOverview inventory={data.inventory} page={stockPage} onPage={setStockPage} />
      </>}
    </>
  );
}
