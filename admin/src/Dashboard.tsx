import { useEffect, useState, type FormEvent } from 'react';
import adminApi, { type DashboardData } from './api';

const money = (value: number) => `$${value.toFixed(2)}`;

function Metric({ label, value, note }: { label: string; value: string | number; note: string }) {
  return <div className="dashboard-metric"><span>{label}</span><strong>{value}</strong><small>{note}</small></div>;
}

export default function Dashboard() {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [range, setRange] = useState({ start: '', end: '' });
  const [revision, setRevision] = useState(0);
  const [stockPage, setStockPage] = useState(1);
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dateError, setDateError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    adminApi.getDashboard(range.start, range.end, stockPage).then(result => {
      if (!cancelled) setData(result);
    }).catch(cause => {
      if (!cancelled) setError(cause instanceof Error ? cause.message : 'Could not load the dashboard.');
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, [range, revision, stockPage]);

  function applyRange(event: FormEvent) {
    event.preventDefault();
    if (startDate && endDate && startDate > endDate) {
      setDateError('Start date must not be after end date.');
      return;
    }
    setDateError(null);
    setRange({ start: startDate, end: endDate });
  }

  const history = data?.sales.history ?? [];
  const chart = history.slice(0, 14).reverse();
  const maxRevenue = chart.reduce((maximum, day) => Math.max(maximum, day.revenue), 0);

  return (
    <>
      <div className="page-heading"><div><div className="eyebrow">STORE OVERVIEW</div><h1>Dashboard</h1><p>Your inventory and sales at a glance.</p></div></div>
      <form className="dashboard-filters" onSubmit={applyRange}>
        <div><strong>Sales period</strong><small>Based on order date, inclusive (UTC)</small></div>
        <label>From<input type="date" value={startDate} onChange={event => setStartDate(event.target.value)} /></label>
        <label>To<input type="date" value={endDate} onChange={event => setEndDate(event.target.value)} /></label>
        <button className="button button-primary" type="submit">Apply</button>
        <button className="button button-secondary" type="button" onClick={() => { setStartDate(''); setEndDate(''); setDateError(null); setRange({ start: '', end: '' }); }}>All time</button>
      </form>
      {dateError && <div className="alert" role="alert">{dateError}</div>}
      {loading && <div className="state" role="status"><span className="spinner" /> Loading dashboard...</div>}
      {!loading && error && <div className="state" role="alert"><div className="state-icon error-icon">!</div><h3>Couldn't load dashboard</h3><p>{error}</p><button className="button button-secondary" onClick={() => setRevision(value => value + 1)}>Try again</button></div>}
      {!loading && !error && data && <>
        <div className="dashboard-section-heading"><div><h2>Inventory</h2><p>Current stock across all products, independent of the sales period.</p></div><span className="panel-tag">LIVE DATA</span></div>
        <div className="dashboard-metrics">
          <Metric label="Total products" value={data.inventory.totalProducts} note={`${data.inventory.activeProducts} active`} />
          <Metric label="Available" value={data.inventory.availableProducts} note="Active products customers can add" />
          <Metric label="Unavailable" value={data.inventory.unavailableProducts} note="Active products below minimum stock" />
          <Metric label="Low stock" value={data.inventory.lowStockProducts} note="At or below their stock threshold" />
        </div>
        <div className="dashboard-section-heading"><div><h2>Sales</h2><p>Delivered order totals; payment status is not considered.</p></div><span className="panel-tag">{range.start || range.end ? 'FILTERED' : 'ALL TIME'}</span></div>
        <div className="dashboard-metrics">
          <Metric label="Delivered sales" value={money(data.sales.deliveredRevenue)} note="Gross delivered order totals" />
          <Metric label="Delivered orders" value={data.sales.deliveredOrders} note="In the selected period" />
          <Metric label="All orders" value={data.sales.totalOrders} note="All statuses in the period" />
          <Metric label="Average order" value={money(data.sales.averageOrderValue)} note="Per delivered order" />
        </div>
        <div className="dashboard-panels">
          <section className="panel dashboard-panel">
            <div className="panel-heading"><div><h2>Sales history</h2><p>Delivered orders by order date (UTC).</p></div></div>
            {history.length === 0 ? <div className="dashboard-empty">No delivered orders in this period.</div> : <>
              <div className="dashboard-chart" aria-hidden="true">
                {chart.map(day => <div className="dashboard-chart-column" key={day.date} title={`${day.date}: ${money(day.revenue)}`}><div className="dashboard-chart-bar" style={{ height: `${maxRevenue ? Math.max(day.revenue / maxRevenue * 100, 2) : 2}%` }} /><span>{day.date === 'Unknown date' ? '—' : day.date.slice(5)}</span></div>)}
              </div>
              <p className="dashboard-chart-note">Most recent {chart.length} days with delivered orders. Full history below.</p>
              <div className="dashboard-history table-scroll"><table><thead><tr><th>Order date (UTC)</th><th>Delivered orders</th><th>Sales</th></tr></thead><tbody>{history.map(day => <tr key={day.date}><td>{day.date}</td><td>{day.orders}</td><td>{money(day.revenue)}</td></tr>)}</tbody></table></div>
            </>}
          </section>
          <section className="panel dashboard-panel">
            <div className="panel-heading"><div><h2>Stock alerts</h2><p>Low or insufficient stock for active products.</p></div></div>
            {data.inventory.alerts.length === 0 ? <div className="dashboard-empty">No stock alerts right now.</div> : <>
              <div className="table-scroll"><table><thead><tr><th>Product</th><th>Stock</th><th>Status</th></tr></thead><tbody>{data.inventory.alerts.map(item => <tr key={item._id}><td><strong>{item.name}</strong><small>{item.sku}</small></td><td>{item.quantity} {item.unit}<small>Threshold: {item.threshold} {item.unit}</small></td><td><span className={`status ${item.available ? 'status-pending' : 'status-failed'}`}><span />{item.available ? 'Low stock' : 'Unavailable'}</span></td></tr>)}</tbody></table></div>
              <div className="panel-footer">Showing {data.inventory.alerts.length} of {data.inventory.attentionProducts} alerts</div>
            </>}
          </section>
        </div>
        <section className="panel dashboard-stock">
          <div className="panel-heading"><div><h2>Stock overview</h2><p>Current inventory for every product, including inactive items.</p></div></div>
          {data.inventory.stock.length === 0 ? <div className="dashboard-empty">{data.inventory.totalProducts ? 'No products on this page.' : 'No products yet.'}</div> :
            <div className="table-scroll"><table><thead><tr><th>Product</th><th>Stock</th><th>Minimum order</th><th>Low-stock threshold</th><th>Availability</th></tr></thead><tbody>{data.inventory.stock.map(item => <tr key={item._id}><td><strong>{item.name}</strong><small>{item.sku}</small></td><td>{item.tracked ? `${item.quantity} ${item.unit}` : 'Not tracked'}</td><td>{item.minimum} {item.unit}</td><td>{item.tracked ? `${item.threshold} ${item.unit}` : '—'}</td><td><span className={`status ${item.status !== 'active' ? '' : item.available ? 'status-active' : 'status-failed'}`}><span />{item.status !== 'active' ? item.status : item.available ? item.backorder && item.tracked ? 'Available (backorder)' : 'Available' : 'Unavailable'}</span></td></tr>)}</tbody></table></div>}
          <div className="dashboard-pagination"><span>Page {data.inventory.stockPage} of {Math.max(data.inventory.stockPages, 1)} · {data.inventory.totalProducts} products</span><div><button className="button button-secondary" type="button" disabled={stockPage <= 1} onClick={() => setStockPage(page => page - 1)}>Previous</button><button className="button button-secondary" type="button" disabled={stockPage >= data.inventory.stockPages} onClick={() => setStockPage(page => page + 1)}>Next</button></div></div>
        </section>
      </>}
    </>
  );
}
