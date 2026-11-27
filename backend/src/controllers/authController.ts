import { Request, Response } from 'express';
import * as authService from '../services/authService';
import { asyncHandler } from '../utils/errors';
import {
  addressSchema,
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  updateProfileSchema,
} from '../validators/schemas';

export const register = asyncHandler(async (req: Request, res: Response) => {
  const payload = registerSchema.parse(req.body);
  const result = await authService.registerCustomer(payload);
  res.status(201).json({ success: true, data: result });
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const payload = loginSchema.parse(req.body);
  const result = await authService.loginCustomer(payload);
  res.json({ success: true, data: result });
});

export const logout = asyncHandler(async (_req: Request, res: Response) => {
  res.json({ success: true, data: { message: 'Logged out successfully.' } });
});

export const forgotPassword = asyncHandler(async (req: Request, res: Response) => {
  const { email } = forgotPasswordSchema.parse(req.body);
  const result = await authService.forgotPassword(email);
  res.json({ success: true, data: result });
});

export const resetPassword = asyncHandler(async (req: Request, res: Response) => {
  const { token, newPassword } = resetPasswordSchema.parse(req.body);
  const result = await authService.resetPassword(token, newPassword);
  res.json({ success: true, data: result });
});

export const getProfile = asyncHandler(async (req: Request, res: Response) => {
  const profile = await authService.getCustomerProfile(req.customer!.id);
  res.json({ success: true, data: profile });
});

export const updateProfile = asyncHandler(async (req: Request, res: Response) => {
  const payload = updateProfileSchema.parse(req.body);
  const profile = await authService.updateCustomerProfile(req.customer!.id, payload);
  res.json({ success: true, data: profile });
});

export const changePassword = asyncHandler(async (req: Request, res: Response) => {
  const payload = changePasswordSchema.parse(req.body);
  const result = await authService.changeCustomerPassword(
    req.customer!.id,
    payload.currentPassword,
    payload.newPassword
  );
  res.json({ success: true, data: result });
});

export const getAddresses = asyncHandler(async (req: Request, res: Response) => {
  const addresses = await authService.listAddresses(req.customer!.id);
  res.json({ success: true, data: addresses });
});

export const addAddress = asyncHandler(async (req: Request, res: Response) => {
  const payload = addressSchema.parse(req.body);
  const address = await authService.createAddress(req.customer!.id, payload);
  res.status(201).json({ success: true, data: address });
});

export const editAddress = asyncHandler(async (req: Request, res: Response) => {
  const payload = addressSchema.parse(req.body);
  const addresses = await authService.updateAddress(req.customer!.id, Number(req.params.id), payload);
  res.json({ success: true, data: addresses });
});

export const removeAddress = asyncHandler(async (req: Request, res: Response) => {
  const addresses = await authService.deleteAddress(req.customer!.id, Number(req.params.id));
  res.json({ success: true, data: addresses });
});

export const getWishlist = asyncHandler(async (req: Request, res: Response) => {
  const items = await authService.getWishlist(req.customer!.id);
  res.json({ success: true, data: items });
});

export const toggleWishlist = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.toggleWishlistItem(req.customer!.id, Number(req.params.productId));
  res.json({ success: true, data: result });
});
