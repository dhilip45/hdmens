import { Request, Response } from 'express';
import { RowDataPacket } from 'mysql2';
import { getPool } from '../config/database';
import * as cartService from '../services/cartService';
import * as orderService from '../services/orderService';
import { asyncHandler } from '../utils/errors';
import {
  applyCouponSchema,
  cartItemSchema,
  createOrderSchema,
  updateCartItemSchema,
} from '../validators/schemas';

export const getCart = asyncHandler(async (req: Request, res: Response) => {
  const cart = await cartService.getCart(req.customer!.id);
  res.json({ success: true, data: cart });
});

export const addToCart = asyncHandler(async (req: Request, res: Response) => {
  const payload = cartItemSchema.parse(req.body);
  const cart = await cartService.addCartItem(req.customer!.id, payload);
  res.status(201).json({ success: true, data: cart });
});

export const updateCartItem = asyncHandler(async (req: Request, res: Response) => {
  const payload = updateCartItemSchema.parse(req.body);
  const cart = await cartService.updateCartItemQuantity(
    req.customer!.id,
    Number(req.params.id),
    payload.quantity
  );
  res.json({ success: true, data: cart });
});

export const removeFromCart = asyncHandler(async (req: Request, res: Response) => {
  const cart = await cartService.removeCartItem(req.customer!.id, Number(req.params.id));
  res.json({ success: true, data: cart });
});

export const applyCoupon = asyncHandler(async (req: Request, res: Response) => {
  const { code } = applyCouponSchema.parse(req.body);
  const cart = await cartService.applyCartCoupon(req.customer!.id, code);
  res.json({ success: true, data: cart });
});

export const getActiveCoupons = asyncHandler(async (_req: Request, res: Response) => {
  const [rows] = await getPool().query<RowDataPacket[]>(
    `SELECT code, description, discount_type, discount_value, min_order_amount, max_discount_amount
     FROM coupons
     WHERE is_active = 1 AND valid_from <= NOW() AND valid_until >= NOW()
     ORDER BY min_order_amount ASC`
  );
  res.json({
    success: true,
    data: rows.map((c) => ({
      code: c.code,
      description: c.description,
      discountType: c.discount_type,
      discountValue: Number(c.discount_value),
      minOrderAmount: Number(c.min_order_amount),
      maxDiscountAmount: c.max_discount_amount ? Number(c.max_discount_amount) : null,
    })),
  });
});

export const placeOrder = asyncHandler(async (req: Request, res: Response) => {
  const payload = createOrderSchema.parse(req.body);
  const order = await orderService.createOrder(req.customer!.id, payload);
  res.status(201).json({ success: true, data: order });
});

export const getMyOrders = asyncHandler(async (req: Request, res: Response) => {
  const orders = await orderService.listCustomerOrders(req.customer!.id);
  res.json({ success: true, data: orders });
});

export const getMyOrderById = asyncHandler(async (req: Request, res: Response) => {
  const order = await orderService.getOrderDetails(Number(req.params.id), req.customer!.id);
  res.json({ success: true, data: order });
});
