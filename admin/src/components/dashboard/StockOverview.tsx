import type { DashboardData } from '../../types';

type Props = { inventory: DashboardData['inventory']; page: number; onPage: (page: number) => void };

export function StockOverview({ inventory, page, onPage }: Props) {
  return (
    <section className="panel dashboard-stock">
      <div className="panel-heading"><div><h2>Stock overview</h2><p>Current inventory for every product, including inactive items.</p></div></div>
      {inventory.stock.length === 0 ? <div className="dashboard-empty">{inventory.totalProducts ? 'No products on this page.' : 'No products yet.'}</div> :
        <div className="table-scroll"><table><thead><tr><th>Product</th><th>Stock</th><th>Minimum order</th><th>Low-stock threshold</th><th>Availability</th></tr></thead><tbody>{inventory.stock.map(item => <tr key={item._id}><td><strong>{item.name}</strong><small>{item.sku}</small></td><td>{item.tracked ? `${item.quantity} ${item.unit}` : 'Not tracked'}</td><td>{item.minimum} {item.unit}</td><td>{item.tracked ? `${item.threshold} ${item.unit}` : '—'}</td><td><span className={`status ${item.status !== 'active' ? '' : item.available ? 'status-active' : 'status-failed'}`}><span />{item.status !== 'active' ? item.status : item.available ? item.backorder && item.tracked ? 'Available (backorder)' : 'Available' : 'Unavailable'}</span></td></tr>)}</tbody></table></div>}
      <div className="dashboard-pagination"><span>Page {inventory.stockPage} of {Math.max(inventory.stockPages, 1)} · {inventory.totalProducts} products</span><div><button className="button button-secondary" type="button" disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</button><button className="button button-secondary" type="button" disabled={page >= inventory.stockPages} onClick={() => onPage(page + 1)}>Next</button></div></div>
    </section>
  );
}
