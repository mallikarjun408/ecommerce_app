import type { Order, OrderStats } from '../types';
import type { AdminHttpClient } from './http';

export class OrderService {
  constructor(private readonly http: AdminHttpClient) {}

  getOrders(params: { search?: string; status?: string; page?: number; limit?: number } = {}) {
    const query = new URLSearchParams({
      search: params.search || '',
      page: String(params.page || 1),
      limit: String(params.limit || 20),
    });
    if (params.status) query.set('status', params.status);
    return this.http.request<Order[]>(`/orders?${query}`).then(response => response.data);
  }

  updateStatus(id: string, status: string) {
    return this.http.request<Order>(`/orders/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }).then(response => response.data);
  }

  updatePaymentStatus(id: string, paymentStatus: string) {
    return this.http.request<Order>(`/orders/${id}/payment-status`, { method: 'PATCH', body: JSON.stringify({ paymentStatus }) }).then(response => response.data);
  }

  getStats() {
    return this.http.request<OrderStats>('/orders/stats').then(response => response.data);
  }
}
