import { Router } from 'express';
import * as commerceController from '../controllers/commerceController';
import { authenticateCustomer } from '../middleware/auth';

const router = Router();

router.use(authenticateCustomer);

router.get('/', commerceController.getCart);
router.post('/items', commerceController.addToCart);
router.put('/items/:id', commerceController.updateCartItem);
router.delete('/items/:id', commerceController.removeFromCart);
router.post('/coupon', commerceController.applyCoupon);

export default router;
