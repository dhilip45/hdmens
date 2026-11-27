import { Request, Response } from 'express';
import * as adminService from '../services/adminService';
import * as orderService from '../services/orderService';
import { asyncHandler } from '../utils/errors';
import {
  loginSchema,
  updateCustomerStatusSchema,
  updateInventorySchema,
  updateOrderStatusSchema,
} from '../validators/schemas';

export const adminLogin = asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = loginSchema.parse(req.body);
  const result = await adminService.loginAdmin(email, password);
  res.json({ success: true, data: result });
});

export const getAdminMe = asyncHandler(async (req: Request, res: Response) => {
  res.json({ success: true, data: req.admin });
});

export const getDashboard = asyncHandler(async (_req: Request, res: Response) => {
  const data = await adminService.getAdminDashboard();
  res.json({ success: true, data });
});

export const getCustomers = asyncHandler(async (req: Request, res: Response) => {
  const data = await adminService.listCustomers(req.query as Record<string, unknown>);
  res.json({ success: true, data });
});

export const getCustomerDetails = asyncHandler(async (req: Request, res: Response) => {
  const data = await adminService.getCustomerById(Number(req.params.id));
  res.json({ success: true, data });
});

export const updateCustomerStatus = asyncHandler(async (req: Request, res: Response) => {
  const { status } = updateCustomerStatusSchema.parse(req.body);
  const data = await adminService.updateCustomerStatus(Number(req.params.id), status);
  res.json({ success: true, data });
});

export const getAdminOrders = asyncHandler(async (req: Request, res: Response) => {
  const data = await adminService.listAdminOrders(req.query as Record<string, unknown>);
  res.json({ success: true, data });
});

export const getAdminOrderDetail = asyncHandler(async (req: Request, res: Response) => {
  const data = await orderService.getOrderDetails(Number(req.params.id));
  res.json({ success: true, data });
});

export const updateOrderStatus = asyncHandler(async (req: Request, res: Response) => {
  const { orderStatus, paymentStatus } = updateOrderStatusSchema.parse(req.body);
  const data = await adminService.updateAdminOrderStatus(
    Number(req.params.id),
    orderStatus,
    paymentStatus
  );
  res.json({ success: true, data });
});

export const getInventory = asyncHandler(async (req: Request, res: Response) => {
  const data = await adminService.listInventory(req.query as Record<string, unknown>);
  res.json({ success: true, data });
});

export const updateInventory = asyncHandler(async (req: Request, res: Response) => {
  const { stockQuantity, lowStockThreshold } = updateInventorySchema.parse(req.body);
  const data = await adminService.updateInventoryStock(
    Number(req.params.variantId),
    stockQuantity,
    lowStockThreshold
  );
  res.json({ success: true, data });
});
