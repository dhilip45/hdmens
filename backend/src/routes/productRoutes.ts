import { Router } from 'express';
import * as productController from '../controllers/productController';
import { authenticateAdmin, authenticateCustomer } from '../middleware/auth';
import { productUpload } from '../middleware/upload';

const router = Router();

router.get('/', productController.getProducts);
router.get('/:id', productController.getProductById);

router.post('/:id/reviews', authenticateCustomer, productController.addReview);

router.post(
  '/upload',
  authenticateAdmin,
  productUpload.single('image'),
  productController.uploadProductImage
);
router.post('/', authenticateAdmin, productController.createProduct);
router.put('/:id', authenticateAdmin, productController.updateProduct);
router.delete('/:id', authenticateAdmin, productController.deleteProduct);

export default router;
