import { Router } from 'express';
import * as commerceController from '../controllers/commerceController';
import { authenticateCustomer } from '../middleware/auth';

const router = Router();

router.use(authenticateCustomer);

router.post('/', commerceController.placeOrder);
router.get('/', commerceController.getMyOrders);
router.get('/:id', commerceController.getMyOrderById);

export default router;
