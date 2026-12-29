const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1/admin';

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  pagination?: { page: number; pages: number; total: number; limit: number };
}

const TOKEN_KEY = 'admin-token';
export const SIGNED_OUT_EVENT = 'admin-signed-out';

export type DashboardData = {
  inventory: {
    totalProducts: number; activeProducts: number; availableProducts: number;
    unavailableProducts: number; lowStockProducts: number; attentionProducts: number;
    alerts: { _id: string; name: string; sku: string; unit: string; quantity: number; threshold: number; minimum: number; available: boolean }[];
    stock: { _id: string; name: string; sku: string; status: string; unit: string; quantity: number; threshold: number; minimum: number; tracked: boolean; backorder: boolean; available: boolean }[];
    stockPage: number; stockPages: number;
  };
  sales: {
    totalOrders: number; deliveredOrders: number; deliveredRevenue: number; averageOrderValue: number;
    history: { date: string; orders: number; revenue: number }[];
  };
};

export const isSignedIn = () => sessionStorage.getItem(TOKEN_KEY) !== null;

export const signOut = () => {
  sessionStorage.removeItem(TOKEN_KEY);
  window.dispatchEvent(new Event(SIGNED_OUT_EVENT));
};

// Fetch wrapper with error handling
const fetchApi = async (endpoint: string, options: RequestInit = {}): Promise<ApiResponse> => {
  const url = `${API_BASE_URL}${endpoint}`;
  const token = sessionStorage.getItem(TOKEN_KEY);
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  // A missing or misconfigured backend answers with HTML or an empty body.
  const data = await response.json().catch(() => null);

  if (response.status === 401 && token) {
    signOut();
  }
  if (!response.ok || !data) {
    const message = data?.message || `API error: ${response.status}. Check that the backend is reachable.`;
    const details = Array.isArray(data?.details) ? data.details.filter((detail: unknown) => typeof detail === 'string').join(' ') : '';
    throw new Error(details ? `${message}: ${details}` : message);
  }

  return data;
};

export const getGoogleClientId = async (): Promise<string> => {
  const { data } = await fetchApi('/auth/config');
  if (typeof data?.clientId !== 'string' || !data.clientId) {
    throw new Error('Invalid Google sign-in configuration.');
  }
  return data.clientId;
};

export const signIn = async (credential: string) => {
  const { data } = await fetchApi('/login', { method: 'POST', body: JSON.stringify({ credential }) });
  if (typeof data?.token !== 'string' || !data.token) {
    throw new Error('Invalid sign-in response from the server.');
  }
  sessionStorage.setItem(TOKEN_KEY, data.token);
};

// Admin API methods
export const adminApi = {
  getDashboard: async (startDate: string, endDate: string, stockPage: number): Promise<DashboardData> => {
    const params = new URLSearchParams();
    if (startDate) params.set('startDate', startDate);
    if (endDate) params.set('endDate', endDate);
    params.set('stockPage', String(stockPage));
    const { data } = await fetchApi(`/dashboard${params.size ? `?${params}` : ''}`);
    if (!data?.inventory || !data?.sales || !Array.isArray(data.inventory.alerts)
      || !Array.isArray(data.inventory.stock) || !Array.isArray(data.sales.history)) {
      throw new Error('Invalid dashboard response.');
    }
    return data;
  },
  // Categories
  getCategoriesPage: (page: number) => fetchApi(`/categories?page=${page}&limit=20`),
  getAllCategories: async () => {
    const categories: unknown[] = [];
    let page = 1;
    let pages: number;
    do {
      const response = await fetchApi(`/categories?page=${page}&limit=100`);
      if (!Array.isArray(response.data) || !response.pagination || !Number.isInteger(response.pagination.pages)) {
        throw new Error('Invalid category list response.');
      }
      categories.push(...response.data);
      pages = response.pagination.pages;
      page += 1;
    } while (page <= pages);
    return categories;
  },
  getCategories: (params?: { search?: string; page?: number; limit?: number }) => {
    const paramsStr = params ?
      `?search=${params.search || ''}&page=${params.page || 1}&limit=${params.limit || 20}` :
      '?page=1&limit=20';
    return fetchApi(`/categories${paramsStr}`).then(r => r.data);
  },

  getCategory: (id: string) => fetchApi(`/categories/${id}`).then(r => r.data),

  createCategory: (data: any) => fetchApi('/categories', {
    method: 'POST',
    body: JSON.stringify(data),
  }).then(r => r.data),

  updateCategory: (id: string, data: any) =>
    fetchApi(`/categories/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }).then(r => r.data),

  deleteCategory: (id: string) =>
    fetchApi(`/categories/${id}`, { method: 'DELETE' }).then(r => r.data),

  // Products
  getProductsPage: (page: number) => fetchApi(`/products?page=${page}&limit=20`),
  getProducts: (params?: { search?: string; category?: string; status?: string; page?: number; limit?: number }) => {
    const search = params?.search || '';
    const category = params?.category || '';
    const status = params?.status || '';
    const page = params?.page || 1;
    const limit = params?.limit || 20;
    let qs = `?search=${search}&page=${page}&limit=${limit}`;
    if (category) qs += `&category=${category}`;
    if (status) qs += `&status=${status}`;
    return fetchApi(`/products${qs}`).then(r => r.data);
  },

  getProduct: (id: string) => fetchApi(`/products/${id}`).then(r => r.data),

  createProduct: (data: any) => fetchApi('/products', {
    method: 'POST',
    body: JSON.stringify(data),
  }).then(r => r.data),

  updateProduct: (id: string, data: any) =>
    fetchApi(`/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }).then(r => r.data),

  deleteProduct: (id: string) =>
    fetchApi(`/products/${id}`, { method: 'DELETE' }).then(r => r.data),

  // Users
  getUsers: (params?: { search?: string; role?: string; status?: string; page?: number; limit?: number }) => {
    const search = params?.search || '';
    const role = params?.role || '';
    const status = params?.status || '';
    const page = params?.page || 1;
    const limit = params?.limit || 20;
    let qs = `?search=${search}&page=${page}&limit=${limit}`;
    if (role) qs += `&role=${role}`;
    if (status) qs += `&status=${status}`;
    return fetchApi(`/users${qs}`).then(r => r.data);
  },

  getUser: (id: string) => fetchApi(`/users/${id}`).then(r => r.data),

  createUser: (data: any) => fetchApi('/users', {
    method: 'POST',
    body: JSON.stringify(data),
  }).then(r => r.data),

  updateUser: (id: string, data: any) =>
    fetchApi(`/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }).then(r => r.data),

  deleteUser: (id: string) =>
    fetchApi(`/users/${id}`, { method: 'DELETE' }).then(r => r.data),

  // Orders
  getOrders: (params?: { search?: string; status?: string; page?: number; limit?: number }) => {
    const search = params?.search || '';
    const status = params?.status || '';
    const page = params?.page || 1;
    const limit = params?.limit || 20;
    let qs = `?search=${search}&page=${page}&limit=${limit}`;
    if (status) qs += `&status=${status}`;
    return fetchApi(`/orders${qs}`).then(r => r.data);
  },

  getOrder: (id: string) => fetchApi(`/orders/${id}`).then(r => r.data),

  updateOrderStatus: (id: string, status: string) =>
    fetchApi(`/orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }).then(r => r.data),

  updatePaymentStatus: (id: string, paymentStatus: string) =>
    fetchApi(`/orders/${id}/payment-status`, {
      method: 'PATCH',
      body: JSON.stringify({ paymentStatus }),
    }).then(r => r.data),

  // Order stats
  getOrderStats: () => fetchApi('/orders/stats').then(r => r.data),
};

export default adminApi;