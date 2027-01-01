import { Router, type RequestHandler } from 'express';

type CustomerControllers = {
  orders: { create: RequestHandler };
  addresses: { get: RequestHandler; save: RequestHandler };
  history: { list: RequestHandler; summary: RequestHandler };
  profile: { get: RequestHandler; save: RequestHandler };
};

export function createCustomerRouter({ orders, addresses, history, profile }: CustomerControllers) {
  const router = Router();
  router.post('/orders', orders.create);
  router.get('/orders', history.list);
  router.get('/summary', history.summary);
  router.get('/profile', profile.get);
  router.put('/profile', profile.save);
  router.get('/address', addresses.get);
  router.put('/address', addresses.save);
  return router;
}
