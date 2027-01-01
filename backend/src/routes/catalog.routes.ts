import { Router, type RequestHandler } from 'express';

export function createCatalogRouter(catalog: { products: RequestHandler; categories: RequestHandler }) {
  const router = Router();
  router.get('/products', catalog.products);
  router.get('/categories', catalog.categories);
  return router;
}
