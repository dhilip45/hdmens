import { z } from 'zod';

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(120),
  email: z.string().trim().email('Valid email is required').max(160),
  phone: z
    .string()
    .trim()
    .regex(/^[+]?[0-9\s-]{10,16}$/, 'Valid phone number is required'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(72, 'Password is too long'),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(10, 'Reset token is required'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters').max(72),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters').max(72),
});

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().regex(/^[+]?[0-9\s-]{10,16}$/, 'Valid phone number is required'),
});

export const addressSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().regex(/^[+]?[0-9\s-]{10,16}$/, 'Valid phone number is required'),
  addressLine1: z.string().trim().min(4).max(255),
  addressLine2: z.string().trim().max(255).optional().nullable(),
  city: z.string().trim().min(2).max(100),
  state: z.string().trim().min(2).max(100),
  postalCode: z.string().trim().min(4).max(20),
  country: z.string().trim().min(2).max(80).default('India'),
  addressType: z.enum(['home', 'work', 'other']).default('home'),
  isDefault: z.boolean().default(false),
});

export const cartItemSchema = z.object({
  productId: z.coerce.number().int().positive(),
  variantId: z.coerce.number().int().positive(),
  quantity: z.coerce.number().int().min(1).max(20).default(1),
});

export const updateCartItemSchema = z.object({
  quantity: z.coerce.number().int().min(0).max(20),
});

export const applyCouponSchema = z.object({
  code: z.string().trim().max(40),
});

export const createOrderSchema = z.object({
  addressId: z.coerce.number().int().positive().optional(),
  shippingAddress: addressSchema.optional(),
  paymentMethod: z.enum(['COD', 'ONLINE']).default('COD'),
  couponCode: z.string().trim().max(40).optional().nullable(),
  notes: z.string().trim().max(500).optional().nullable(),
  directItems: z
    .array(
      z.object({
        productId: z.coerce.number().int().positive(),
        variantId: z.coerce.number().int().positive(),
        quantity: z.coerce.number().int().min(1).max(20),
      })
    )
    .optional(),
});

export const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().trim().min(3).max(150),
  comment: z.string().trim().min(10).max(2000),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(500).optional().nullable(),
  imageUrl: z.string().trim().max(500).optional().nullable(),
  displayOrder: z.coerce.number().int().min(0).default(0),
});

export const productVariantInputSchema = z.object({
  id: z.coerce.number().int().positive().optional(),
  sku: z.string().trim().min(3).max(64),
  size: z.string().trim().min(1).max(20),
  colorName: z.string().trim().min(1).max(50),
  colorHex: z.string().trim().min(4).max(16).default('#111111'),
  additionalPrice: z.coerce.number().min(0).default(0),
  stockQuantity: z.coerce.number().int().min(0).default(0),
  lowStockThreshold: z.coerce.number().int().min(0).default(8),
});

export const productInputSchema = z.object({
  categoryId: z.coerce.number().int().positive(),
  productCode: z.string().trim().min(3).max(32),
  name: z.string().trim().min(3).max(200),
  brand: z.string().trim().min(2).max(100).default("HD Men's Collections"),
  shortDescription: z.string().trim().max(320).optional().nullable(),
  description: z.string().trim().min(10),
  materialInfo: z.string().trim().max(300).optional().nullable(),
  fitType: z.string().trim().max(80).optional().nullable(),
  careInstructions: z.string().trim().max(255).optional().nullable(),
  originalPrice: z.coerce.number().positive(),
  sellingPrice: z.coerce.number().positive(),
  isNewArrival: z.boolean().default(false),
  isTrending: z.boolean().default(false),
  isBestSeller: z.boolean().default(false),
  isBudgetFriendly: z.boolean().default(false),
  isPremium: z.boolean().default(false),
  isSeasonalOffer: z.boolean().default(false),
  isFeatured: z.boolean().default(false),
  isActive: z.boolean().default(true),
  images: z
    .array(
      z.object({
        imageUrl: z.string().trim().min(1).max(600),
        altText: z.string().trim().max(200).optional().nullable(),
        isPrimary: z.boolean().default(false),
      })
    )
    .optional(),
  variants: z.array(productVariantInputSchema).min(1, 'At least one size/colour variant is required'),
});

export const updateOrderStatusSchema = z.object({
  orderStatus: z.enum(['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled']),
  paymentStatus: z.enum(['Pending', 'Paid', 'Failed', 'Refunded']).optional(),
});

export const updateInventorySchema = z.object({
  stockQuantity: z.coerce.number().int().min(0),
  lowStockThreshold: z.coerce.number().int().min(0).optional(),
});

export const updateCustomerStatusSchema = z.object({
  status: z.enum(['active', 'inactive']),
});
