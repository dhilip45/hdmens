import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { adminApi, api } from '../services/api';
import { AdminUser, User, WishlistItem } from '../types';

interface AuthContextValue {
  user: User | null;
  admin: AdminUser | null;
  wishlistIds: Set<number>;
  wishlistItems: WishlistItem[];
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: { fullName: string; email: string; phone: string; password: string }) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  refreshWishlist: () => Promise<void>;
  toggleWishlist: (productId: number) => Promise<boolean>;
  loginAdmin: (email: string, password: string) => Promise<void>;
  logoutAdmin: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [wishlistItems, setWishlistItems] = useState<WishlistItem[]>([]);
  const [loading, setLoading] = useState(true);

  const wishlistIds = new Set(wishlistItems.map((w) => w.id));

  const refreshWishlist = useCallback(async () => {
    const token = localStorage.getItem('hd_customer_token');
    if (!token) {
      setWishlistItems([]);
      return;
    }
    try {
      const res = await api.get('/auth/wishlist');
      setWishlistItems(res.data.data || []);
    } catch {
      setWishlistItems([]);
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    const token = localStorage.getItem('hd_customer_token');
    if (!token) {
      setUser(null);
      return;
    }
    try {
      const res = await api.get('/auth/profile');
      setUser(res.data.data);
      await refreshWishlist();
    } catch {
      localStorage.removeItem('hd_customer_token');
      setUser(null);
      setWishlistItems([]);
    }
  }, [refreshWishlist]);

  useEffect(() => {
    async function hydrate() {
      setLoading(true);
      await refreshProfile();
      const adminToken = localStorage.getItem('hd_admin_token');
      if (adminToken) {
        try {
          const res = await adminApi.get('/admin/me');
          setAdmin(res.data.data);
        } catch {
          localStorage.removeItem('hd_admin_token');
          setAdmin(null);
        }
      }
      setLoading(false);
    }
    hydrate();
  }, [refreshProfile]);

  const login = async (email: string, password: string) => {
    const res = await api.post('/auth/login', { email, password });
    localStorage.setItem('hd_customer_token', res.data.data.token);
    setUser(res.data.data.user);
    await refreshWishlist();
  };

  const register = async (payload: {
    fullName: string;
    email: string;
    phone: string;
    password: string;
  }) => {
    const res = await api.post('/auth/register', payload);
    localStorage.setItem('hd_customer_token', res.data.data.token);
    setUser(res.data.data.user);
    await refreshWishlist();
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // ignore network errors on stateless logout
    }
    localStorage.removeItem('hd_customer_token');
    setUser(null);
    setWishlistItems([]);
  };

  const toggleWishlist = async (productId: number): Promise<boolean> => {
    const res = await api.post(`/auth/wishlist/${productId}`);
    setWishlistItems(res.data.data.items || []);
    return Boolean(res.data.data.wishlisted);
  };

  const loginAdmin = async (email: string, password: string) => {
    const res = await adminApi.post('/admin/login', { email, password });
    localStorage.setItem('hd_admin_token', res.data.data.token);
    setAdmin(res.data.data.admin);
  };

  const logoutAdmin = () => {
    localStorage.removeItem('hd_admin_token');
    setAdmin(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        admin,
        wishlistIds,
        wishlistItems,
        loading,
        login,
        register,
        logout,
        refreshProfile,
        refreshWishlist,
        toggleWishlist,
        loginAdmin,
        logoutAdmin,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
