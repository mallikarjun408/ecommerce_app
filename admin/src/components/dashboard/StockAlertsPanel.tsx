import type { DashboardData } from '../../types';

export function StockAlertsPanel({ alerts, total }: { alerts: DashboardData['inventory']['alerts']; total: number }) {
  return (
    <section className="panel dashboard-panel">
      <div className="panel-heading"><div><h2>Stock alerts</h2><p>Low or insufficient stock for active products.</p></div></div>
      {alerts.length === 0 ? <div className="dashboard-empty">No stock alerts right now.</div> : <>
        <div className="table-scroll"><table><thead><tr><th>Product</th><th>Stock</th><th>Status</th></tr></thead><tbody>{alerts.map(item => <tr key={item._id}><td><strong>{item.name}</strong><small>{item.sku}</small></td><td>{item.quantity} {item.unit}<small>Threshold: {item.threshold} {item.unit}</small></td><td><span className={`status ${item.available ? 'status-pending' : 'status-failed'}`}><span />{item.available ? 'Low stock' : 'Unavailable'}</span></td></tr>)}</tbody></table></div>
        <div className="panel-footer">Showing {alerts.length} of {total} alerts</div>
      </>}
    </section>
  );
}
