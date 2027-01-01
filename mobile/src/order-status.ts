import type { CustomerOrder, OrderStatus } from './types';

export const statusLabels: Record<OrderStatus, string> = {
  pending: 'Order placed',
  confirmed: 'Confirmed',
  processing: 'Being prepared',
  shipped: 'On the way',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  returned: 'Returned',
};

export const paymentLabels: Record<CustomerOrder['paymentStatus'], string> = {
  pending: 'Payment pending', paid: 'Paid', failed: 'Payment failed', refunded: 'Refunded',
};

export const progressSteps: OrderStatus[] = ['pending', 'confirmed', 'processing', 'shipped', 'delivered'];
