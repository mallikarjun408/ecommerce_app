import { useCallback, useEffect, useState } from 'react';
import { loadCatalog } from '../catalog';
import type { Category, Product } from '../types';

export function useCatalog() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const catalog = await loadCatalog();
      setProducts(catalog.products);
      setCategories(catalog.categories);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { products, categories, loading, error, reload };
}
