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

export type DeliveryAddress = {
  recipientName: string; phone: string; street: string; city: string;
  state: string; postalCode: string; country: string;
};

export type OrderSubmission = {
  submissionId: string;
  address: DeliveryAddress;
  items: { productId: string; quantity: number }[];
};

export type OrderConfirmation = { orderNumber: string; total: number };

export type CustomerProfile = { name: string; photo: string };

export type OrderStatus = 'pending' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'returned';

export type CustomerOrder = {
  _id: string;
  orderNumber: string;
  status: OrderStatus;
  paymentStatus: 'pending' | 'paid' | 'failed' | 'refunded';
  total: number;
  createdAt: string;
  items: { product: string; productName: string; quantity: number; unit: MeasurementUnit; total: number }[];
};

export type FrequentItem = {
  productId: string; productName: string; unit: MeasurementUnit; lastQuantity: number; timesOrdered: number;
};
