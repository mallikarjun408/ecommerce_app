// The abstractions that services and controllers depend on. Each is kept to what its consumer needs.
import type { MeasurementUnit } from '../domain/catalog-fields';
import type { CustomerProfile } from '../domain/customer-profile';
import type { DateRange } from '../domain/dashboard-query';
import type { DeliveryAddress } from '../domain/delivery-address';
import type { OrderStatus } from '../domain/order-status';
import type { Page, PageRequest } from '../domain/pagination';
import type { Customer, OrderableProduct, ReservedItem, StockedProduct } from '../domain/types';

export type Criteria = Record<string, unknown>;

export interface CrudService {
  list(criteria: Criteria, page: PageRequest): Promise<Page>;
  get(id: string): Promise<unknown>;
  create(data: unknown): Promise<unknown>;
  update(id: string, data: unknown): Promise<unknown>;
  remove(id: string): Promise<unknown>;
}

export interface UserStatusStore {
  setStatus(id: string, status: unknown): Promise<unknown>;
}

export type EditableCategory = {
  _id: unknown;
  allowedUnits: MeasurementUnit[];
  set(changes: any): unknown;
  validate(): Promise<unknown>;
  save(): Promise<unknown>;
};

export interface CategoryLookup {
  findById(id: unknown): Promise<EditableCategory | null>;
}

export interface CategoryStore extends CategoryLookup {
  list(criteria: Criteria, page: PageRequest): Promise<Page>;
  create(data: unknown): Promise<unknown>;
  delete(id: string): Promise<unknown>;
}

export interface ProductUnitUsage {
  usesUnitsOutside(categoryId: unknown, allowedUnits: MeasurementUnit[]): Promise<boolean>;
}

export type EditableProduct = {
  category?: unknown;
  unit: MeasurementUnit;
  set(changes: any): unknown;
  set(path: string, value: unknown): unknown;
  validate(): Promise<unknown>;
  save(): Promise<unknown>;
};

export interface ProductStore {
  list(criteria: Criteria, page: PageRequest): Promise<Page>;
  findById(id: string): Promise<unknown>;
  findForUpdate(id: string): Promise<EditableProduct | null>;
  build(data: unknown): EditableProduct;
  delete(id: string): Promise<unknown>;
}

/** Opaque handle that keeps reads and writes inside one database transaction. */
export type Transaction = object;

export interface UnitOfWork {
  run(work: (transaction: Transaction) => Promise<void>): Promise<void>;
}

export interface StockStore {
  findById(id: unknown, transaction: Transaction): Promise<StockedProduct | null>;
  findMany(ids: string[], transaction: Transaction): Promise<OrderableProduct[]>;
  setQuantity(id: unknown, quantity: number, transaction: Transaction): Promise<void>;
}

export type ManagedOrder = { customerUid?: string; status: OrderStatus; items: ReservedItem[] };

export interface AdminOrderStore {
  list(criteria: Criteria, page: PageRequest): Promise<Page>;
  findDetailed(id: string): Promise<unknown>;
  findById(id: string, transaction?: Transaction): Promise<ManagedOrder | null>;
  save(order: ManagedOrder, transaction: Transaction): Promise<void>;
  updateStatus(id: string, status: unknown): Promise<unknown>;
  updatePaymentStatus(id: string, paymentStatus: unknown): Promise<unknown>;
  stats(range: { from?: Date; to?: Date }): Promise<object>;
}

export type PlacedOrder = { customerUid?: string; submissionFingerprint?: string; orderNumber: string; total: number };

export type NewOrderItem = {
  product: unknown; productName: string; productSlug: string; quantity: number;
  unit: MeasurementUnit; price: number; total: number; reservedQuantity: number;
};

export type NewOrder = {
  id: string; orderNumber: string; fingerprint: string; customer: Customer;
  address: DeliveryAddress; items: NewOrderItem[]; total: number;
};

export interface PlacementOrderStore {
  findById(id: string, transaction?: Transaction): Promise<PlacedOrder | null>;
  insert(order: NewOrder, transaction: Transaction): Promise<void>;
}

export interface AddressStore {
  find(customerUid: string): Promise<{ address: DeliveryAddress } | null>;
  upsert(customerUid: string, address: DeliveryAddress): Promise<void>;
}

export interface CustomerOrderHistory {
  list(customerUid: string, page: PageRequest): Promise<Page>;
  active(customerUid: string, limit: number): Promise<unknown[]>;
  frequentItems(customerUid: string, limit: number): Promise<unknown[]>;
}

export interface ProfileStore {
  find(customerUid: string): Promise<CustomerProfile | null>;
  upsert(customerUid: string, profile: CustomerProfile): Promise<void>;
}

type Totals = Record<string, number>;

export interface DashboardStore {
  inventory(skip: number, limit: number): Promise<{ totals: Totals[]; alerts: unknown[]; stock: unknown[] } | undefined>;
  sales(range: DateRange): Promise<{ totals: Totals[]; history: unknown[] } | undefined>;
}

export interface PublicCatalog {
  activeProducts(): Promise<unknown>;
  activeCategories(): Promise<unknown>;
}

export interface LoginAttemptStore {
  /** Counts one attempt in the window ending at `windowEnd` and returns the window's total. */
  record(windowEnd: number): Promise<number>;
}

export type IdentityVerifier = (credential: string, clientId: string) => Promise<string | null>;

export type CustomerIdentity = {
  uid: string; email?: string; email_verified?: boolean; phone_number?: string;
  firebase?: { sign_in_provider?: string };
};

export type CustomerTokenVerifier = (token: string, projectId: string) => Promise<CustomerIdentity>;
