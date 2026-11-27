import { Router } from 'express';
import * as authController from '../controllers/authController';
import { authenticateCustomer } from '../middleware/auth';

const router = Router();

router.post('/register', authController.register);
router.post('/login', authController.login);
router.post('/logout', authController.logout);
router.post('/forgot-password', authController.forgotPassword);
router.post('/reset-password', authController.resetPassword);

router.get('/profile', authenticateCustomer, authController.getProfile);
router.put('/profile', authenticateCustomer, authController.updateProfile);
router.put('/change-password', authenticateCustomer, authController.changePassword);

router.get('/addresses', authenticateCustomer, authController.getAddresses);
router.post('/addresses', authenticateCustomer, authController.addAddress);
router.put('/addresses/:id', authenticateCustomer, authController.editAddress);
router.delete('/addresses/:id', authenticateCustomer, authController.removeAddress);

router.get('/wishlist', authenticateCustomer, authController.getWishlist);
router.post('/wishlist/:productId', authenticateCustomer, authController.toggleWishlist);

export default router;
