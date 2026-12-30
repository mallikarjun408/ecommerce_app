import { money } from '../../format';
import type { DashboardData } from '../../types';

export function SalesHistoryPanel({ history }: { history: DashboardData['sales']['history'] }) {
  const chart = history.slice(0, 14).reverse();
  const maxRevenue = chart.reduce((maximum, day) => Math.max(maximum, day.revenue), 0);
  return (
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
  );
}
