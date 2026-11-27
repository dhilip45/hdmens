import {
  Boxes,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Package,
  ShoppingCart,
  Users,
} from 'lucide-react';
import { useEffect } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Logo } from '../components/Logo';
import { useAuth } from '../context/AuthContext';

const ADMIN_NAV = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/products', label: 'Products & Categories', icon: Package, end: false },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingCart, end: false },
  { to: '/admin/customers', label: 'Customers', icon: Users, end: false },
  { to: '/admin/inventory', label: 'Inventory', icon: Boxes, end: false },
];

export function AdminLayout() {
  const { admin, loading, logoutAdmin } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && !admin) {
      navigate('/admin/login');
    }
  }, [loading, admin, navigate]);

  if (loading || !admin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAFAFA] text-sm text-neutral-500">
        Verifying admin session...
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-[#F5F5F4] text-[#0A0A0A]">
      {/* Sidebar */}
      <aside className="w-64 bg-[#0A0A0A] text-white hidden md:flex flex-col justify-between shrink-0">
        <div>
          <div className="px-6 py-6 border-b border-neutral-800">
            <Logo inverted />
            <p className="text-[10px] uppercase tracking-[0.2em] text-neutral-500 mt-3">
              Admin Operations
            </p>
          </div>

          <nav className="p-4 space-y-1">
            {ADMIN_NAV.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-4 py-3 text-xs font-medium uppercase tracking-[0.12em] transition-colors ${
                      isActive
                        ? 'bg-white text-[#0A0A0A]'
                        : 'text-neutral-300 hover:bg-neutral-900 hover:text-white'
                    }`
                  }
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-neutral-800 space-y-3">
          <div className="px-2">
            <p className="text-xs font-semibold text-white">{admin.fullName}</p>
            <p className="text-[11px] text-neutral-400 truncate">{admin.email}</p>
          </div>
          <Link
            to="/"
            className="flex items-center gap-2 px-3 py-2 text-xs text-neutral-300 hover:text-white hover:bg-neutral-900"
          >
            <ExternalLink className="w-3.5 h-3.5" /> View Live Store
          </Link>
          <button
            onClick={() => {
              logoutAdmin();
              navigate('/admin/login');
            }}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs text-red-400 hover:bg-neutral-900"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile Admin Header */}
        <header className="md:hidden bg-[#0A0A0A] text-white px-4 py-3 flex items-center justify-between">
          <Logo inverted />
          <div className="flex items-center gap-3 text-xs">
            <Link to="/admin" className="underline">Home</Link>
            <Link to="/admin/products" className="underline">Products</Link>
            <Link to="/admin/orders" className="underline">Orders</Link>
            <Link to="/admin/customers" className="underline">Users</Link>
            <Link to="/admin/inventory" className="underline">Stock</Link>
          </div>
        </header>

        <main className="flex-1 p-5 sm:p-8 overflow-x-hidden">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
