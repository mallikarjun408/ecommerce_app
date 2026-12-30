import type { DashboardData } from '../types';
import type { AdminHttpClient } from './http';

export class DashboardService {
  constructor(private readonly http: AdminHttpClient) {}

  async getDashboard(startDate: string, endDate: string, stockPage: number) {
    const params = new URLSearchParams();
    if (startDate) params.set('startDate', startDate);
    if (endDate) params.set('endDate', endDate);
    params.set('stockPage', String(stockPage));
    const { data } = await this.http.request<DashboardData>(`/dashboard${params.size ? `?${params}` : ''}`);
    if (!data?.inventory || !data?.sales || !Array.isArray(data.inventory.alerts)
      || !Array.isArray(data.inventory.stock) || !Array.isArray(data.sales.history)) {
      throw new Error('Invalid dashboard response.');
    }
    return data;
  }
}
