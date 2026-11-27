export interface User {
  id: number;
  customerCode: string;
  fullName: string;
  email: string;
  phone: string;
  status: 'active' | 'inactive';
  createdAt?: string;
}

export interface AdminUser {
  id: number;
  fullName: string;
  email: string;
  role: 'super_admin' | 'manager' | 'inventory_staff';
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  displayOrder: number;
  isActive: boolean;
  productCount: number;
}

export interface ProductImage {
  id?: number;
  imageUrl: string;
  altText?: string | null;
  isPrimary: boolean;
}

export interface ProductVariant {
  id: number;
  sku: string;
  size: string;
  colorName: string;
  colorHex: string;
  additionalPrice: number;
  stockQuantity: number;
  lowStockThreshold?: number;
}

export interface ProductReview {
  id: number;
  rating: number;
  title: string;
  comment: string;
  isVerifiedPurchase: boolean;
  customerName: string;
  createdAt: string;
}

export interface Product {
  id: number;
  categoryId: number;
  categoryName: string;
  categorySlug: string;
  productCode: string;
  name: string;
  slug: string;
  brand: string;
  shortDescription: string | null;
  description?: string;
  materialInfo: string | null;
  fitType: string | null;
  careInstructions?: string | null;
  originalPrice: number;
  sellingPrice: number;
  discountPercentage: number;
  ratingAvg: number;
  ratingCount: number;
  isNewArrival: boolean;
  isTrending: boolean;
  isBestSeller: boolean;
  isBudgetFriendly: boolean;
  isPremium: boolean;
  isSeasonalOffer: boolean;
  isFeatured: boolean;
  isActive: boolean;
  primaryImage?: string;
  images: ProductImage[];
  sizes?: string[];
  colors?: Array<{ name: string; hex: string }>;
  variants: ProductVariant[];
  totalStock: number;
  availabilityStatus: 'In Stock' | 'Low Stock' | 'Out of Stock';
  reviews?: ProductReview[];
  similarProducts?: Product[];
}

export interface CartItem {
  id: number;
  productId: number;
  variantId: number;
  productName: string;
  productSlug: string;
  productCode: string;
  sku: string;
  size: string;
  colorName: string;
  colorHex: string;
  unitPrice: number;
  originalPrice: number;
  quantity: number;
  lineTotal: number;
  stockQuantity: number;
  imageUrl: string;
}

export interface Cart {
  cartId: number;
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  discountAmount: number;
  shippingFee: number;
  taxAmount: number;
  totalAmount: number;
  appliedCoupon: { code: string; description: string } | null;
}

export interface Address {
  id: number;
  fullName: string;
  phone: string;
  addressLine1: string;
  addressLine2?: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  addressType: 'home' | 'work' | 'other';
  isDefault: boolean;
}

export interface OrderItem {
  id: number;
  productId: number;
  variantId: number;
  productName: string;
  productCode: string;
  sku: string;
  size: string;
  colorName: string;
  unitPrice: number;
  quantity: number;
  totalPrice: number;
  imageUrl?: string;
}

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Processing'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled';

export interface Order {
  id: number;
  orderNumber: string;
  userId: number;
  shippingName: string;
  shippingPhone: string;
  shippingAddressLine1: string;
  shippingAddressLine2?: string | null;
  shippingCity: string;
  shippingState: string;
  shippingPostalCode: string;
  shippingCountry: string;
  subtotal: number;
  discountAmount: number;
  shippingFee: number;
  taxAmount: number;
  totalAmount: number;
  couponCode?: string | null;
  orderStatus: OrderStatus;
  paymentMethod: 'COD' | 'ONLINE';
  paymentStatus: 'Pending' | 'Paid' | 'Failed' | 'Refunded';
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
  items: OrderItem[];
}

export interface WishlistItem {
  id: number;
  productCode: string;
  name: string;
  slug: string;
  brand: string;
  originalPrice: number;
  sellingPrice: number;
  discountPercentage: number;
  ratingAvg: number;
  ratingCount: number;
  categoryName: string;
  categorySlug: string;
  primaryImage: string;
  inStock: boolean;
}

export interface Coupon {
  code: string;
  description: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minOrderAmount: number;
  maxDiscountAmount: number | null;
}
