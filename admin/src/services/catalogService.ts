import type { Category, CategoryInput, Product, ProductInput } from '../types';
import type { HttpClient } from './http';

export class CatalogService {
  constructor(private readonly http: HttpClient) {}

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

  async saveCategory(data: CategoryInput, id?: string) {
    await this.save('/categories', data, id);
  }

  getProductsPage(page: number) {
    return this.http.request<Product[]>(`/products?page=${page}&limit=20`);
  }

  async saveProduct(data: ProductInput, id?: string) {
    await this.save('/products', data, id);
  }

  private save(path: string, data: object, id?: string) {
    return this.http.request(id ? `${path}/${id}` : path, { method: id ? 'PUT' : 'POST', body: JSON.stringify(data) });
  }
}
