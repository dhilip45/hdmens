import { Router } from 'express';
import * as adminController from '../controllers/adminController';
import { authenticateAdmin } from '../middleware/auth';

const router = Router();

router.use(authenticateAdmin);

router.get('/', adminController.getCustomers);
router.get('/:id', adminController.getCustomerDetails);
router.patch('/:id/status', adminController.updateCustomerStatus);

export default router;
