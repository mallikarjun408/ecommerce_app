import { useCallback, useState } from 'react';
import { orderService } from '../api';
import { errorMessage } from '../errors';
import type { Order, OrderStatus, PaymentStatus } from '../types';
import { useList } from './useList';

type Options = { onError: (message: string | null) => void; onChanged: () => void };

export function useOrders({ onError, onChanged }: Options) {
  const [query, setQuery] = useState('');
  const load = useCallback(() => orderService.getOrders(query), [query]);
  const { items, loading, error, reload } = useList<Order>(load);
  const [updating, setUpdating] = useState<string | null>(null);

  async function update(orderId: string, change: () => Promise<void>) {
    setUpdating(orderId);
    onError(null);
    try {
      await change();
      await reload();
      onChanged();
    } catch (cause) {
      onError(errorMessage(cause));
    } finally {
      setUpdating(null);
    }
  }

  return {
    orders: items, loading, error, reload, query, updating,
    // Searching for the same term again refreshes the results.
    search: (term: string) => { if (term === query) void reload(); else setQuery(term); },
    updateStatus: (id: string, status: OrderStatus) => update(id, () => orderService.updateStatus(id, status)),
    updatePaymentStatus: (id: string, status: PaymentStatus) => update(id, () => orderService.updatePaymentStatus(id, status)),
  };
}
