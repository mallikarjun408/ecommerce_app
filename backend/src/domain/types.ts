import type { MeasurementUnit } from './catalog-fields';

export type Customer = { uid: string; email?: string; phone?: string };

export type StockedProduct = {
  _id: unknown;
  name: string;
  unit?: MeasurementUnit;
  stock: { quantity: number; trackInventory: boolean; allowBackorder: boolean };
};

export type OrderableProduct = StockedProduct & {
  slug: string;
  price: number;
  status: string;
  minimumQuantity?: number;
  orderIncrement?: number;
};

export type ReservedItem = { product: unknown; productName: string; reservedQuantity?: number };
