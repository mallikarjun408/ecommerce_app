import { Router, type RequestHandler } from 'express';
import type { CrudController } from '../controllers/crud.controller';

type Handlers<Names extends string> = Record<Names, RequestHandler>;

type AdminControllers = {
  dashboard: Handlers<'get'>;
  categories: CrudController;
  products: CrudController;
  users: CrudController;
  userStatus: Handlers<'toggle'>;
  orders: Handlers<'list' | 'get' | 'stats' | 'updateStatus' | 'updatePaymentStatus'>;
};

function addCrudRoutes(router: Router, path: string, controller: CrudController) {
  router.get(path, controller.list);
  router.get(`${path}/:id`, controller.get);
  router.post(path, controller.create);
  router.put(`${path}/:id`, controller.update);
  router.delete(`${path}/:id`, controller.remove);
}

export function createAdminRouter({ dashboard, categories, products, users, userStatus, orders }: AdminControllers) {
  const router = Router();
  router.get('/dashboard', dashboard.get);

  addCrudRoutes(router, '/categories', categories);
  addCrudRoutes(router, '/products', products);
  addCrudRoutes(router, '/users', users);
  router.patch('/users/:id/toggle-status', userStatus.toggle);

  router.get('/orders', orders.list);
  router.get('/orders/stats', orders.stats);
  router.get('/orders/:id', orders.get);
  router.patch('/orders/:id/status', orders.updateStatus);
  router.patch('/orders/:id/payment-status', orders.updatePaymentStatus);
  return router;
}
