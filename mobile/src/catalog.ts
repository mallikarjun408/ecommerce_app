import { API_URL } from './config';
import type { Category, Product } from './types';

async function get<T>(path: string): Promise<T[]> {
  const response = await fetch(`${API_URL}/api/v1/catalog${path}`);
  if (!response.ok) {
    throw new Error(`Request failed (${response.status})`);
  }
  const body = await response.json();
  return body.data ?? [];
}

export async function loadCatalog() {
  const [products, categories] = await Promise.all([
    get<Product>('/products'),
    get<Category>('/categories'),
  ]);
  return { products, categories };
}
