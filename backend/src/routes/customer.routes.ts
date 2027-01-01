import { Router, type RequestHandler } from 'express';

type CustomerControllers = {
  orders: { create: RequestHandler };
  addresses: { get: RequestHandler; save: RequestHandler };
};

export function createCustomerRouter({ orders, addresses }: CustomerControllers) {
  const router = Router();
  router.post('/orders', orders.create);
  router.get('/address', addresses.get);
  router.put('/address', addresses.save);
  return router;
}
