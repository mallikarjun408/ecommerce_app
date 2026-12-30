import type { ReactNode } from 'react';
import { CategoriesPage } from './pages/CategoriesPage';
import { DashboardPage } from './pages/DashboardPage';
import { OrdersPage } from './pages/OrdersPage';
import { ProductsPage } from './pages/ProductsPage';
import { UsersPage } from './pages/UsersPage';

// Adding a page only needs a new entry here; the sidebar and router read this list.
export const routes: { path: string; label: string; icon: string; element: ReactNode }[] = [
  { path: '/dashboard', label: 'Dashboard', icon: 'dashboard', element: <DashboardPage /> },
  { path: '/products', label: 'Products', icon: 'products', element: <ProductsPage /> },
  { path: '/categories', label: 'Categories', icon: 'categories', element: <CategoriesPage /> },
  { path: '/users', label: 'Customers', icon: 'users', element: <UsersPage /> },
  { path: '/orders', label: 'Orders', icon: 'orders', element: <OrdersPage /> },
];
