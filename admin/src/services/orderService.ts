import type { Order, OrderStats, OrderStatus, PaymentStatus } from '../types';
import type { HttpClient } from './http';

export class OrderService {
  constructor(private readonly http: HttpClient) {}

  async getOrders(search: string) {
    const query = new URLSearchParams({ search, page: '1', limit: '20' });
    return (await this.http.request<Order[]>(`/orders?${query}`)).data;
  }

  async updateStatus(id: string, status: OrderStatus) {
    await this.patch(`/orders/${id}/status`, { status });
  }

  async updatePaymentStatus(id: string, paymentStatus: PaymentStatus) {
    await this.patch(`/orders/${id}/payment-status`, { paymentStatus });
  }

  async getStats() {
    return (await this.http.request<OrderStats>('/orders/stats')).data;
  }

  private patch(path: string, data: object) {
    return this.http.request(path, { method: 'PATCH', body: JSON.stringify(data) });
  }
}
