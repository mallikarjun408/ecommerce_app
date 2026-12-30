import type { Category, CategoryInput, Product, ProductInput } from '../types';
import type { AdminHttpClient, ApiResponse } from './http';

export class CatalogService {
  constructor(private readonly http: AdminHttpClient) {}

  getCategoriesPage(page: number) {
    return this.http.request<Category[]>(`/categories?page=${page}&limit=20`);
  }

  async getAllCategories() {
    const categories: Category[] = [];
    let page = 1;
    let pages: number;
    do {
      const response = await this.http.request<Category[]>(`/categories?page=${page}&limit=100`);
      if (!Array.isArray(response.data) || !response.pagination || !Number.isInteger(response.pagination.pages)) {
        throw new Error('Invalid category list response.');
      }
      categories.push(...response.data);
      pages = response.pagination.pages;
      page += 1;
    } while (page <= pages);
    return categories;
  }

  createCategory(data: CategoryInput) {
    return this.http.request<Category>('/categories', { method: 'POST', body: JSON.stringify(data) }).then(response => response.data);
  }

  updateCategory(id: string, data: CategoryInput) {
    return this.http.request<Category>(`/categories/${id}`, { method: 'PUT', body: JSON.stringify(data) }).then(response => response.data);
  }

  getProductsPage(page: number): Promise<ApiResponse<Product[]>> {
    return this.http.request<Product[]>(`/products?page=${page}&limit=20`);
  }

  createProduct(data: ProductInput) {
    return this.http.request<Product>('/products', { method: 'POST', body: JSON.stringify(data) }).then(response => response.data);
  }

  updateProduct(id: string, data: ProductInput) {
    return this.http.request<Product>(`/products/${id}`, { method: 'PUT', body: JSON.stringify(data) }).then(response => response.data);
  }
}
