import { useState } from 'react';
import { orderService } from '../api';
import { errorMessage } from '../errors';
import type { OrderStats } from '../types';

export function useOrderStats(onError: (message: string | null) => void) {
  const [stats, setStats] = useState<OrderStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [visible, setVisible] = useState(false);

  async function toggle() {
    if (visible) { setVisible(false); return; }
    setVisible(true);
    setLoading(true);
    onError(null);
    try {
      setStats(await orderService.getStats() ?? null);
    } catch (cause) {
      onError(errorMessage(cause));
      setVisible(false);
    } finally {
      setLoading(false);
    }
  }

  function reset() {
    setStats(null);
    setVisible(false);
  }

  return { stats, loading, visible, toggle, reset };
}
