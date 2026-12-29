const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1/admin';

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

// Fetch wrapper with error handling
const fetchApi = async (endpoint: string, options: RequestInit = {}): Promise<ApiResponse> => {
  const url = `${API_BASE_URL}${endpoint}`;
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || `API error: ${response.status}`);
  }

  return data;
};

// Admin API methods
export const adminApi = {
  // Categories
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