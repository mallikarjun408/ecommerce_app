import type { Category, CategoryInput, Customer, DashboardData, Product, ProductInput } from './types';
import { AdminAuthService } from './services/authService';
import { CatalogService } from './services/catalogService';
import { DashboardService } from './services/dashboardService';
import { AdminHttpClient, HttpAdminSession, type ApiResponse } from './services/http';
import { OrderService } from './services/orderService';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1/admin';
export const SIGNED_OUT_EVENT = 'admin-signed-out';

export type { ApiResponse } from './services/http';
export type { DashboardData } from './types';

const session = new HttpAdminSession();
let http: AdminHttpClient;

const unauthorized = () => {
  session.clear();
  window.dispatchEvent(new Event(SIGNED_OUT_EVENT));
};

http = new AdminHttpClient(API_BASE_URL, session, unauthorized);
const auth = new AdminAuthService(http, session);
const catalogService = new CatalogService(http);
const dashboardService = new DashboardService(http);
const orderService = new OrderService(http);

export const isSignedIn = () => auth.isSignedIn();
export const signOut = () => {
  auth.signOut();
  window.dispatchEvent(new Event(SIGNED_OUT_EVENT));
};
export const getGoogleClientId = () => auth.getGoogleClientId();
export const signIn = (credential: string) => auth.signIn(credential);

export const adminApi = {
  getDashboard: (startDate: string, endDate: string, stockPage: number) =>
    dashboardService.getDashboard(startDate, endDate, stockPage),

  getCategoriesPage: (page: number) => catalogService.getCategoriesPage(page),
  getAllCategories: () => catalogService.getAllCategories(),
  getCategories: (params?: { search?: string; page?: number; limit?: number }) =>
    http.request<Category[]>(`/categories?search=${params?.search || ''}&page=${params?.page || 1}&limit=${params?.limit || 20}`).then(response => response.data),
  getCategory: (id: string) =>
    http.request<Category>(`/categories/${id}`).then(response => response.data),
  createCategory: (data: CategoryInput) => catalogService.createCategory(data),
  updateCategory: (id: string, data: CategoryInput) => catalogService.updateCategory(id, data),
  deleteCategory: (id: string) =>
    http.request(`/categories/${id}`, { method: 'DELETE' }).then(response => response.data),

  getProductsPage: (page: number) => catalogService.getProductsPage(page),
  getProducts: (params?: { search?: string; category?: string; status?: string; page?: number; limit?: number }) => {
    const query = new URLSearchParams({
      search: params?.search || '',
      page: String(params?.page || 1),
      limit: String(params?.limit || 20),
    });
    if (params?.category) query.set('category', params.category);
    if (params?.status) query.set('status', params.status);
    return http.request<Product[]>(`/products?${query}`).then(response => response.data);
  },
  getProduct: (id: string) =>
    http.request<Product>(`/products/${id}`).then(response => response.data),
  createProduct: (data: ProductInput) => catalogService.createProduct(data),
  updateProduct: (id: string, data: ProductInput) => catalogService.updateProduct(id, data),
  deleteProduct: (id: string) =>
    http.request(`/products/${id}`, { method: 'DELETE' }).then(response => response.data),

  getUsers: (params?: { search?: string; role?: string; status?: string; page?: number; limit?: number }) => {
    const query = new URLSearchParams({
      search: params?.search || '',
      role: params?.role || '',
      status: params?.status || '',
      page: String(params?.page || 1),
      limit: String(params?.limit || 20),
    });
    return http.request<Customer[]>(`/users?${query}`).then(response => response.data);
  },
  getUser: (id: string) =>
    http.request<Customer>(`/users/${id}`).then(response => response.data),
  createUser: (data: Omit<Customer, '_id'>) =>
    http.request<Customer>('/users', { method: 'POST', body: JSON.stringify(data) }).then(response => response.data),
  updateUser: (id: string, data: Partial<Omit<Customer, '_id'>>) =>
    http.request<Customer>(`/users/${id}`, { method: 'PUT', body: JSON.stringify(data) }).then(response => response.data),
  deleteUser: (id: string) =>
    http.request(`/users/${id}`, { method: 'DELETE' }).then(response => response.data),

  getOrders: (params?: { search?: string; status?: string; page?: number; limit?: number }) =>
    orderService.getOrders(params),
  getOrder: (id: string) =>
    http.request(`/orders/${id}`).then(response => response.data),
  updateOrderStatus: (id: string, status: string) => orderService.updateStatus(id, status),
  updatePaymentStatus: (id: string, paymentStatus: string) => orderService.updatePaymentStatus(id, paymentStatus),
  getOrderStats: () => orderService.getStats(),
};

export default adminApi;
