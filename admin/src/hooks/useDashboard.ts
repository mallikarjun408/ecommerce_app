import { useCallback, useState } from 'react';
import { dashboardService } from '../api';
import { useResource } from './useResource';

export type SalesPeriod = { start: string; end: string };

export function useDashboard() {
  const [period, setPeriod] = useState<SalesPeriod>({ start: '', end: '' });
  const [stockPage, setStockPage] = useState(1);
  const load = useCallback(() => dashboardService.getDashboard(period.start, period.end, stockPage), [period, stockPage]);
  return { ...useResource(load), period, setPeriod, stockPage, setStockPage };
}
