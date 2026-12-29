import { Router } from 'express';
import { createOrder } from '../controllers/customer-order.controller';

const router = Router();
router.post('/orders', createOrder);
export default router;
