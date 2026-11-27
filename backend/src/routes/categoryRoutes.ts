import { Router } from 'express';
import * as productController from '../controllers/productController';
import { authenticateAdmin } from '../middleware/auth';

const router = Router();

router.get('/', productController.getCategories);
router.post('/', authenticateAdmin, productController.createCategory);

export default router;
