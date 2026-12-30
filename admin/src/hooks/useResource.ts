import { useCallback, useEffect, useRef, useState } from 'react';
import { errorMessage } from '../errors';

export function useResource<T>(loader: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const request = useRef(0);

  const reload = useCallback(async () => {
    const current = ++request.current;
    setLoading(true);
    setError(null);
    try {
      const result = await loader();
      if (current === request.current) setData(() => result);
    } catch (cause) {
      if (current === request.current) setError(errorMessage(cause));
    } finally {
      if (current === request.current) setLoading(false);
    }
  }, [loader]);

  // Responses to superseded or unmounted requests are ignored.
  useEffect(() => { void reload(); return () => { request.current += 1; }; }, [reload]);

  return { data, loading, error, reload };
}
