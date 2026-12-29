import { Platform } from 'react-native';

// Web goes through the Vite proxy; 10.0.2.2 is the host machine as seen from the Android emulator.
const HOST = Platform.select({ web: '', android: 'http://10.0.2.2:5000', default: 'http://localhost:5000' });

export type Category = { _id: string; name: string; isActive: boolean };

export type Product = {
  _id: string;
  name: string;
  description?: string;
  price: number;
  status: string;
  category?: { _id: string; name: string } | null;
  stock?: { quantity: number; trackInventory: boolean; allowBackorder: boolean };
  images?: { url: string }[];
};

// UI testing only: a released app must not call the admin API.
async function get<T>(path: string): Promise<T[]> {
  const response = await fetch(`${HOST}/api/v1/admin${path}`);
  if (!response.ok) {
    throw new Error(`Request failed (${response.status})`);
  }
  const body = await response.json();
  return body.data ?? [];
}

export async function loadCatalog() {
  const [products, categories] = await Promise.all([
    get<Product>('/products?status=active&limit=100'),
    get<Category>('/categories?limit=100'),
  ]);
  return { products, categories: categories.filter(category => category.isActive) };
}
