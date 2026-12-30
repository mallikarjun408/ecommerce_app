import { useCallback, useEffect, useRef, useState } from 'react';
import type { ApiResponse } from '../api';
import { errorMessage } from '../errors';

export function useList<T>(loader: () => Promise<unknown>) {
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const request = useRef(0);

  const reload = useCallback(async () => {
    const current = ++request.current;
    setLoading(true);
    setError(null);
    try {
      const data = await loader();
      if (!Array.isArray(data)) throw new Error('The server returned an unexpected response.');
      if (current === request.current) setItems(data);
    } catch (err) {
      if (current === request.current) setError(errorMessage(err));
    } finally {
      if (current === request.current) setLoading(false);
    }
  }, [loader]);

  useEffect(() => { void reload(); }, [reload]);
  return { items, loading, error, reload };
}

export function usePageList<T>(loader: (page: number) => Promise<ApiResponse>) {
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<T[]>([]);
  const [pages, setPages] = useState(0);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const request = useRef(0);
  const reload = useCallback(async () => {
    const current = ++request.current;
    setLoading(true);
    setError(null);
    try {
      const result = await loader(page);
      if (!Array.isArray(result.data) || !result.pagination || !Number.isInteger(result.pagination.pages)
        || !Number.isInteger(result.pagination.total)) throw new Error('The server returned an unexpected response.');
      if (request.current === current) {
        setItems(result.data);
        setPages(result.pagination.pages);
        setTotal(result.pagination.total);
      }
    } catch (cause) {
      if (request.current === current) setError(errorMessage(cause));
    } finally {
      if (request.current === current) setLoading(false);
    }
  }, [loader, page]);
  useEffect(() => { void reload(); return () => { request.current += 1; }; }, [reload]);
  return { items, loading, error, reload, page, pages, total, setPage };
}
