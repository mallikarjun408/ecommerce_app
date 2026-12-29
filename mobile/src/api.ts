import { API_URL } from './config';

export type Category = { _id: string; name: string };
export type MeasurementUnit = 'kg' | 'g' | 'l' | 'ml' | 'piece';

export type Product = {
  _id: string;
  name: string;
  description?: string;
  price: number;
  unit?: MeasurementUnit;
  minimumQuantity?: number;
  orderIncrement?: number;
  category?: { _id: string; name: string } | null;
  stock?: { quantity: number; trackInventory: boolean; allowBackorder: boolean };
  images?: { url: string }[];
};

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
