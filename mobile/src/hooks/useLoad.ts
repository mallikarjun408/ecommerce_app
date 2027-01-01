import { useCallback, useEffect, useRef, useState } from 'react';

export function useLoad<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const request = useRef(0);

  const reload = useCallback(async () => {
    const current = ++request.current;
    setLoading(true);
    setError(null);
    try {
      const result = await load();
      if (current === request.current) setData(() => result);
    } catch (cause) {
      if (current === request.current) setError(cause instanceof Error ? cause.message : 'Something went wrong.');
    } finally {
      if (current === request.current) setLoading(false);
    }
  }, [load]);

  useEffect(() => { void reload(); return () => { request.current += 1; }; }, [reload]);

  return { data, loading, error, reload };
}
