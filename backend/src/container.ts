// Composition root: the only place that chooses implementations and connects the layers.
import { getAdminAuthConfig } from './config/admin-auth';
import { connectMongo } from './config/mongo';
import { createAdminAuthController } from './controllers/admin-auth.controller';
import { createAdminOrderController } from './controllers/admin-order.controller';
import { createCatalogController } from './controllers/catalog.controller';
import { createCrudController } from './controllers/crud.controller';
import { createCustomerAddressController } from './controllers/customer-address.controller';
import { createCustomerHistoryController } from './controllers/customer-history.controller';
import { createCustomerOrderController } from './controllers/customer-order.controller';
import { createCustomerProfileController } from './controllers/customer-profile.controller';
import { createDashboardController } from './controllers/dashboard.controller';
import { createUserStatusController } from './controllers/user-status.controller';
import { verifyFirebaseToken } from './integrations/firebase-identity';
import { verifyGoogleIdentity } from './integrations/google-identity';
import { createRequireAdmin } from './middleware/admin-auth.middleware';
import { createRequireCustomer } from './middleware/customer-auth.middleware';
import { createDatabaseMiddleware } from './middleware/database.middleware';
import { createLoginLimiter } from './middleware/login-limit.middleware';
import { MongoCategoryRepository } from './repositories/category.repository';
import { MongoCustomerAddressRepository } from './repositories/customer-address.repository';
import { MongoCustomerHistoryRepository } from './repositories/customer-history.repository';
import { MongoCustomerProfileRepository } from './repositories/customer-profile.repository';
import { MongoDashboardRepository } from './repositories/dashboard.repository';
import { MongoLoginAttemptStore } from './repositories/login-attempt.repository';
import { MongoOrderRepository } from './repositories/order.repository';
import { MongoProductRepository, MongoStockRepository } from './repositories/product.repository';
import { MongoPublicCatalog } from './repositories/public-catalog.repository';
import { MongoUnitOfWork } from './repositories/unit-of-work';
import { MongoUserRepository } from './repositories/user.repository';
import { createAdminRouter } from './routes/admin.routes';
import { createCatalogRouter } from './routes/catalog.routes';
import { createCustomerRouter } from './routes/customer.routes';
import { AddressService } from './services/address.service';
import { AdminAuthService } from './services/admin-auth.service';
import { AdminOrderService } from './services/admin-order.service';
import { CategoryService } from './services/category.service';
import { CustomerHistoryService } from './services/customer-history.service';
import { CustomerProfileService } from './services/customer-profile.service';
import { DashboardService } from './services/dashboard.service';
import { InventoryService } from './services/inventory.service';
import { OrderPlacementService } from './services/order-placement.service';
import { ProductService } from './services/product.service';

const unitOfWork = new MongoUnitOfWork();
const categories = new MongoCategoryRepository();
const products = new MongoProductRepository();
const users = new MongoUserRepository();
const orders = new MongoOrderRepository();
const stock = new MongoStockRepository();
const inventory = new InventoryService(stock);

export const controllers = {
  adminAuth: createAdminAuthController(new AdminAuthService(verifyGoogleIdentity), getAdminAuthConfig),
  dashboard: createDashboardController(new DashboardService(new MongoDashboardRepository())),
  categories: createCrudController(new CategoryService(categories, products), 'Category'),
  products: createCrudController(new ProductService(products, categories), 'Product'),
  users: createCrudController(users, 'User'),
  userStatus: createUserStatusController(users),
  orders: createAdminOrderController(new AdminOrderService(orders, inventory, unitOfWork)),
  catalog: createCatalogController(new MongoPublicCatalog()),
  customerOrders: createCustomerOrderController(new OrderPlacementService(orders, stock, inventory, unitOfWork)),
  addresses: createCustomerAddressController(new AddressService(new MongoCustomerAddressRepository())),
  customerHistory: createCustomerHistoryController(new CustomerHistoryService(new MongoCustomerHistoryRepository())),
  customerProfile: createCustomerProfileController(new CustomerProfileService(new MongoCustomerProfileRepository())),
};

export const middleware = {
  database: createDatabaseMiddleware(connectMongo),
  limitLogin: createLoginLimiter(new MongoLoginAttemptStore()),
  requireAdmin: createRequireAdmin(getAdminAuthConfig),
  requireCustomer: createRequireCustomer(() => process.env.FIREBASE_PROJECT_ID?.trim(), verifyFirebaseToken),
};

export const routers = {
  admin: createAdminRouter(controllers),
  catalog: createCatalogRouter(controllers.catalog),
  customer: createCustomerRouter({
    orders: controllers.customerOrders, addresses: controllers.addresses,
    history: controllers.customerHistory, profile: controllers.customerProfile,
  }),
};
