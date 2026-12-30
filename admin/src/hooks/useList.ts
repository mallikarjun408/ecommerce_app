import { useCallback, useState } from 'react';
import type { ApiResponse } from '../services/http';
import { useResource } from './useResource';

const unexpected = 'The server returned an unexpected response.';

export function useList<T>(loader: () => Promise<T[] | undefined>) {
  const load = useCallback(async () => {
    const data = await loader();
    if (!Array.isArray(data)) throw new Error(unexpected);
    return data;
  }, [loader]);
  const { data, loading, error, reload } = useResource(load);
  return { items: data ?? [], loading, error, reload };
}

export function usePageList<T>(loader: (page: number) => Promise<ApiResponse<T[]>>) {
  const [page, setPage] = useState(1);
  const load = useCallback(async () => {
    const { data, pagination } = await loader(page);
    if (!Array.isArray(data) || !pagination || !Number.isInteger(pagination.pages)
      || !Number.isInteger(pagination.total)) throw new Error(unexpected);
    return { items: data, pages: pagination.pages, total: pagination.total };
  }, [loader, page]);
  const { data, loading, error, reload } = useResource(load);
  return { items: data?.items ?? [], pages: data?.pages ?? 0, total: data?.total ?? 0, page, setPage, loading, error, reload };
}
