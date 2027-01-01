import { parseDashboardQuery } from '../domain/dashboard-query';
import type { Criteria, DashboardStore } from './ports';

const STOCK_PAGE_SIZE = 20;

export class DashboardService {
  constructor(private readonly store: DashboardStore) {}

  async overview(query: Criteria) {
    const { range, stockPage } = parseDashboardQuery(query, STOCK_PAGE_SIZE);
    const [inventory, sales] = await Promise.all([
      this.store.inventory((stockPage - 1) * STOCK_PAGE_SIZE, STOCK_PAGE_SIZE),
      this.store.sales(range),
    ]);
    if (!inventory || !sales) throw new Error('Dashboard aggregation returned no result.');
    const inventoryTotals = inventory.totals[0] ?? {
      totalProducts: 0, activeProducts: 0, availableProducts: 0, unavailableProducts: 0, lowStockProducts: 0, attentionProducts: 0,
    };
    const salesTotals = sales.totals[0] ?? { totalOrders: 0, deliveredOrders: 0, deliveredRevenue: 0 };
    return {
      inventory: {
        ...inventoryTotals, alerts: inventory.alerts, stock: inventory.stock,
        stockPage, stockPages: Math.ceil(inventoryTotals.totalProducts / STOCK_PAGE_SIZE),
      },
      sales: {
        ...salesTotals,
        averageOrderValue: salesTotals.deliveredOrders ? salesTotals.deliveredRevenue / salesTotals.deliveredOrders : 0,
        history: sales.history,
      },
    };
  }
}
