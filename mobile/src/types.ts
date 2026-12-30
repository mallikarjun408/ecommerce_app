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
