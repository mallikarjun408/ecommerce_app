import type { MeasurementUnit } from './catalog';

export type Category = { _id: string; name: string; slug: string; isActive: boolean; allowedUnits?: MeasurementUnit[]; imageUrl?: string };

export type Product = {
  _id: string;
  name: string;
  sku: string;
  price: number;
  unit?: MeasurementUnit;
  minimumQuantity?: number;
  orderIncrement?: number;
  description?: string;
  slug: string;
  status: string;
  category?: { _id: string; name: string } | null;
  stock?: { quantity?: number; lowStockThreshold?: number; trackInventory?: boolean; allowBackorder?: boolean };
  images?: { _id?: string; url: string; alt?: string; isPrimary?: boolean; sortOrder?: number }[];
};

export type Customer = { _id: string; firstName: string; lastName: string; email: string; role: string; status: string };

export const orderStatuses = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'returned'] as const;
export const paymentStatuses = ['pending', 'paid', 'failed', 'refunded'] as const;
export type OrderStatus = (typeof orderStatuses)[number];
export type PaymentStatus = (typeof paymentStatuses)[number];

export type Order = {
  _id: string;
  orderNumber: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  total: number;
  createdAt: string;
  user?: { firstName: string; lastName: string } | null;
  customerEmail?: string;
  customerPhone?: string;
  shippingAddress?: { recipientName?: string; phone?: string; street?: string; city?: string; state?: string; postalCode?: string; country?: string };
  items?: { productName: string; quantity: number; unit: string; total: number }[];
};

export type OrderStats = {
  totalOrders: number;
  deliveredOrders: number;
  cancelledOrders: number;
  pendingPayments: number;
  revenue: number;
};

export type CategoryInput = {
  name: string;
  slug: string;
  allowedUnits: MeasurementUnit[];
  imageUrl: string;
};

export type ProductInput = {
  name: string;
  slug: string;
  sku: string;
  description: string;
  price: number;
  unit: MeasurementUnit;
  minimumQuantity: number;
  orderIncrement: number;
  stock: { quantity: number; lowStockThreshold: number; trackInventory: boolean; allowBackorder: boolean };
  images: Product['images'];
  category: string | null;
};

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
