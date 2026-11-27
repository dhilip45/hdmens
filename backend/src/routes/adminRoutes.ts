import { Router } from 'express';
import * as adminController from '../controllers/adminController';
import { authenticateAdmin, requireAdminRoles } from '../middleware/auth';

const router = Router();

router.post('/login', adminController.adminLogin);

router.use(authenticateAdmin);

router.get('/me', adminController.getAdminMe);
router.get('/dashboard', adminController.getDashboard);
router.get('/orders', adminController.getAdminOrders);
router.get('/orders/:id', adminController.getAdminOrderDetail);
router.put(
  '/orders/:id/status',
  requireAdminRoles('super_admin', 'manager'),
  adminController.updateOrderStatus
);
router.get('/inventory', adminController.getInventory);
router.put('/inventory/:variantId', adminController.updateInventory);

export default router;
