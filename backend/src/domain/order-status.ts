import { ApiError } from './api-error';

export const orderStatuses = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'returned'] as const;
export type OrderStatus = typeof orderStatuses[number];

/** Orders the customer is still waiting for. */
export const activeStatuses: readonly OrderStatus[] = ['pending', 'confirmed', 'processing', 'shipped'];
/** Orders that did not end in a purchase. */
export const abandonedStatuses: readonly OrderStatus[] = ['cancelled', 'returned'];

const transitions: Record<OrderStatus, readonly OrderStatus[]> = {
  pending: ['confirmed', 'processing', 'shipped', 'delivered', 'cancelled'],
  confirmed: ['processing', 'shipped', 'delivered', 'cancelled'],
  processing: ['shipped', 'delivered', 'cancelled'],
  shipped: ['delivered', 'returned'],
  delivered: ['returned'],
  returned: [],
  cancelled: [],
};

export function assertKnownStatus(status: unknown): asserts status is OrderStatus {
  if (!orderStatuses.includes(status as OrderStatus)) throw new ApiError(400, 'Invalid order status.');
}

export function assertTransition(from: OrderStatus, to: OrderStatus) {
  if (from === 'cancelled' && to !== 'cancelled') {
    throw new ApiError(409, 'A cancelled order cannot be reopened. Create a new order instead.');
  }
  if (from !== to && !transitions[from]?.includes(to)) {
    throw new ApiError(409, 'That order status transition is not allowed.');
  }
}
