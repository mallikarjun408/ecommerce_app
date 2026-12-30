import { Router } from 'express';
import { createOrder } from '../controllers/customer-order.controller';
import { getAddress, saveAddress } from '../controllers/customer-address.controller';

const router = Router();
router.post('/orders', createOrder);
router.get('/address', getAddress);
router.put('/address', saveAddress);
export default router;
