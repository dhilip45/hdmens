import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';
import { Cart, CartItem } from '../types';
import { useAuth } from './AuthContext';

export interface BuyNowPayload {
  productId: number;
  variantId: number;
  quantity: number;
  productName: string;
  productCode: string;
  size: string;
  colorName: string;
  unitPrice: number;
  imageUrl: string;
}

interface CartContextValue {
  cart: Cart;
  loading: boolean;
  buyNowItem: BuyNowPayload | null;
  setBuyNowItem: (item: BuyNowPayload | null) => void;
  refreshCart: () => Promise<void>;
  addToCart: (input: {
    productId: number;
    variantId: number;
    quantity?: number;
    guestItem?: Omit<CartItem, 'id' | 'lineTotal'>;
  }) => Promise<void>;
  updateItemQuantity: (itemId: number, quantity: number) => Promise<void>;
  removeItem: (itemId: number) => Promise<void>;
  applyCoupon: (code: string) => Promise<void>;
}

const EMPTY_CART: Cart = {
  cartId: 0,
  items: [],
  itemCount: 0,
  subtotal: 0,
  discountAmount: 0,
  shippingFee: 0,
  taxAmount: 0,
  totalAmount: 0,
  appliedCoupon: null,
};

const GUEST_CART_KEY = 'hd_guest_cart_items';

function computeGuestCart(items: CartItem[]): Cart {
  const subtotal = Number(items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0).toFixed(2));
  const shippingFee = subtotal === 0 ? 0 : subtotal >= 999 ? 0 : 79;
  const taxAmount = Number((subtotal * 0.05).toFixed(2));
  const totalAmount = Number((subtotal + shippingFee + taxAmount).toFixed(2));
  return {
    cartId: 0,
    items,
    itemCount: items.reduce((sum, i) => sum + i.quantity, 0),
    subtotal,
    discountAmount: 0,
    shippingFee,
    taxAmount,
    totalAmount,
    appliedCoupon: null,
  };
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [cart, setCart] = useState<Cart>(EMPTY_CART);
  const [loading, setLoading] = useState(false);
  const [buyNowItem, setBuyNowItem] = useState<BuyNowPayload | null>(null);

  const loadGuestCart = useCallback(() => {
    try {
      const raw = localStorage.getItem(GUEST_CART_KEY);
      const parsed: CartItem[] = raw ? JSON.parse(raw) : [];
      setCart(computeGuestCart(parsed));
    } catch {
      setCart(EMPTY_CART);
    }
  }, []);

  const refreshCart = useCallback(async () => {
    if (!user) {
      loadGuestCart();
      return;
    }
    setLoading(true);
    try {
      // Sync guest cart items into MySQL cart on login
      const rawGuest = localStorage.getItem(GUEST_CART_KEY);
      if (rawGuest) {
        const guestItems: CartItem[] = JSON.parse(rawGuest);
        for (const item of guestItems) {
          try {
            await api.post('/cart/items', {
              productId: item.productId,
              variantId: item.variantId,
              quantity: item.quantity,
            });
          } catch {
            // Skip out-of-stock guest items gracefully
          }
        }
        localStorage.removeItem(GUEST_CART_KEY);
      }
      const res = await api.get('/cart');
      setCart(res.data.data);
    } finally {
      setLoading(false);
    }
  }, [user, loadGuestCart]);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  const addToCart = async (input: {
    productId: number;
    variantId: number;
    quantity?: number;
    guestItem?: Omit<CartItem, 'id' | 'lineTotal'>;
  }) => {
    const qty = input.quantity ?? 1;
    if (user) {
      const res = await api.post('/cart/items', {
        productId: input.productId,
        variantId: input.variantId,
        quantity: qty,
      });
      setCart(res.data.data);
      return;
    }

    const raw = localStorage.getItem(GUEST_CART_KEY);
    const existing: CartItem[] = raw ? JSON.parse(raw) : [];
    const idx = existing.findIndex((i) => i.variantId === input.variantId);
    if (idx >= 0) {
      existing[idx].quantity += qty;
      existing[idx].lineTotal = Number((existing[idx].unitPrice * existing[idx].quantity).toFixed(2));
    } else if (input.guestItem) {
      existing.push({
        ...input.guestItem,
        id: Date.now(),
        quantity: qty,
        lineTotal: Number((input.guestItem.unitPrice * qty).toFixed(2)),
      });
    }
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(existing));
    setCart(computeGuestCart(existing));
  };

  const updateItemQuantity = async (itemId: number, quantity: number) => {
    if (user) {
      const res = await api.put(`/cart/items/${itemId}`, { quantity });
      setCart(res.data.data);
      return;
    }
    const raw = localStorage.getItem(GUEST_CART_KEY);
    let existing: CartItem[] = raw ? JSON.parse(raw) : [];
    if (quantity <= 0) {
      existing = existing.filter((i) => i.id !== itemId);
    } else {
      existing = existing.map((i) =>
        i.id === itemId
          ? { ...i, quantity, lineTotal: Number((i.unitPrice * quantity).toFixed(2)) }
          : i
      );
    }
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(existing));
    setCart(computeGuestCart(existing));
  };

  const removeItem = async (itemId: number) => {
    if (user) {
      const res = await api.delete(`/cart/items/${itemId}`);
      setCart(res.data.data);
      return;
    }
    const raw = localStorage.getItem(GUEST_CART_KEY);
    const existing: CartItem[] = (raw ? JSON.parse(raw) : []).filter((i: CartItem) => i.id !== itemId);
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(existing));
    setCart(computeGuestCart(existing));
  };

  const applyCoupon = async (code: string) => {
    if (!user) {
      throw new Error('Please log in to apply promo coupons.');
    }
    const res = await api.post('/cart/coupon', { code });
    setCart(res.data.data);
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        loading,
        buyNowItem,
        setBuyNowItem,
        refreshCart,
        addToCart,
        updateItemQuantity,
        removeItem,
        applyCoupon,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
