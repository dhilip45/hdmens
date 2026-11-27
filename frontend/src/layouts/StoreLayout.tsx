import { Heart, Menu, Search, ShieldCheck, ShoppingBag, User, X } from 'lucide-react';
import { useState } from 'react';
import { Link, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { Logo } from '../components/Logo';

const NAV_LINKS = [
  { label: 'New Arrivals', to: '/shop?collection=new_arrival' },
  { label: 'Shirts', to: '/shop?category=mens-shirts' },
  { label: 'T-Shirts & Polos', to: '/shop?category=t-shirts,polo-t-shirts' },
  { label: 'Jeans & Trousers', to: '/shop?category=jeans,trousers' },
  { label: 'Formal', to: '/shop?category=formal-wear' },
  { label: 'Traditional', to: '/shop?category=traditional-wear' },
  { label: 'Jackets & Hoodies', to: '/shop?category=jackets,hoodies' },
  { label: 'Under ₹999', to: '/shop?collection=budget_friendly' },
];

export function StoreLayout() {
  const { user, wishlistItems } = useAuth();
  const { cart } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [newsletterEmail, setNewsletterEmail] = useState('');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    navigate(q ? `/shop?search=${encodeURIComponent(q)}` : '/shop');
  };

  const handleNewsletter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    showToast('Thank you for subscribing to HD Men’s Collections.');
    setNewsletterEmail('');
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#0A0A0A]">
      {/* Announcement Strip */}
      <div className="bg-[#0A0A0A] text-white text-[11px] tracking-[0.16em] uppercase py-2 px-4 text-center">
        Free Express Shipping Above ₹999 · Use Code <span className="font-semibold underline">HDWELCOME10</span> for 10% Off
      </div>

      {/* Main Sticky Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-neutral-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              className="lg:hidden p-2 -ml-2 text-[#0A0A0A]"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <Link to="/" aria-label="HD Men's Collections Home">
              <Logo />
            </Link>
          </div>

          {/* Search Bar (Desktop) */}
          <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-md mx-4">
            <div className="relative w-full">
              <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search shirts, polos, linen, denim..."
                className="w-full h-10 pl-10 pr-4 bg-neutral-100 border border-transparent focus:border-[#0A0A0A] focus:bg-white text-sm outline-none transition-colors"
              />
            </div>
          </form>

          {/* Right Action Icons */}
          <div className="flex items-center gap-2 sm:gap-4">
            <Link
              to="/admin/login"
              className="hidden sm:inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.12em] text-neutral-500 hover:text-[#0A0A0A] px-2 py-1"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Admin
            </Link>

            {user ? (
              <Link
                to="/account"
                className="inline-flex items-center gap-1.5 text-xs font-medium hover:opacity-70 px-2 py-1"
              >
                <User className="w-4 h-4" />
                <span className="hidden sm:inline">{user.fullName.split(' ')[0]}</span>
              </Link>
            ) : (
              <div className="flex items-center gap-2 text-xs font-medium">
                <Link to="/login" className="hover:underline px-1.5 py-1">
                  Login
                </Link>
                <span className="text-neutral-300">/</span>
                <Link to="/register" className="hover:underline px-1.5 py-1">
                  Register
                </Link>
              </div>
            )}

            <Link
              to={user ? '/account?tab=wishlist' : '/login'}
              className="relative p-2 hover:bg-neutral-100 transition-colors"
              aria-label="Wishlist"
            >
              <Heart className="w-5 h-5" />
              {wishlistItems.length > 0 && (
                <span className="absolute top-1 right-0.5 w-4 h-4 bg-[#0A0A0A] text-white text-[10px] font-semibold flex items-center justify-center rounded-full">
                  {wishlistItems.length}
                </span>
              )}
            </Link>

            <Link
              to="/cart"
              className="relative p-2 hover:bg-neutral-100 transition-colors flex items-center gap-1.5"
              aria-label="Shopping Bag"
            >
              <ShoppingBag className="w-5 h-5" />
              {cart.itemCount > 0 && (
                <span className="w-5 h-5 bg-[#0A0A0A] text-white text-[10px] font-semibold flex items-center justify-center rounded-full">
                  {cart.itemCount}
                </span>
              )}
            </Link>
          </div>
        </div>

        {/* Desktop Secondary Category Nav */}
        <nav className="hidden lg:block border-t border-neutral-100 bg-white">
          <div className="max-w-7xl mx-auto px-6 lg:px-8 flex items-center justify-between h-11 text-[11px] font-medium uppercase tracking-[0.14em] text-neutral-700">
            <div className="flex items-center gap-7">
              <Link to="/shop" className="text-[#0A0A0A] font-semibold hover:opacity-70">
                Shop All
              </Link>
              {NAV_LINKS.map((item) => (
                <Link key={item.label} to={item.to} className="hover:text-[#0A0A0A] transition-colors">
                  {item.label}
                </Link>
              ))}
            </div>
            <Link to="/shop?collection=seasonal_offer" className="text-red-700 font-semibold hover:underline">
              Seasonal Offers
            </Link>
          </div>
        </nav>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-neutral-200 bg-white px-4 py-4 space-y-4">
            <form onSubmit={handleSearch} className="relative">
              <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search products..."
                className="w-full h-10 pl-9 pr-3 bg-neutral-100 text-sm outline-none"
              />
            </form>
            <div className="grid grid-cols-2 gap-2.5 text-xs uppercase tracking-[0.1em]">
              <Link
                to="/shop"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 border-b border-neutral-100 font-semibold"
              >
                All Collections
              </Link>
              {NAV_LINKS.map((item) => (
                <Link
                  key={item.label}
                  to={item.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-2 border-b border-neutral-100 text-neutral-700"
                >
                  {item.label}
                </Link>
              ))}
              <Link
                to="/admin/login"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 text-neutral-600"
              >
                Admin Panel
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="bg-[#0A0A0A] text-white mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          <div className="space-y-4">
            <Logo inverted />
            <p className="text-xs leading-relaxed text-neutral-400 max-w-xs">
              Premium Style. Trusted Quality. Affordable Prices. Contemporary menswear crafted through
              trusted wholesale sourcing for every generation.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-[0.18em] mb-4 text-neutral-200">
              Collections
            </h4>
            <ul className="space-y-2.5 text-xs text-neutral-400">
              <li><Link to="/shop?category=mens-shirts" className="hover:text-white">Men&apos;s Shirts</Link></li>
              <li><Link to="/shop?category=t-shirts" className="hover:text-white">T-Shirts &amp; Polos</Link></li>
              <li><Link to="/shop?category=jeans" className="hover:text-white">Denim &amp; Trousers</Link></li>
              <li><Link to="/shop?category=formal-wear" className="hover:text-white">Formal Tailoring</Link></li>
              <li><Link to="/shop?category=traditional-wear" className="hover:text-white">Traditional Wear</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-[0.18em] mb-4 text-neutral-200">
              Customer Care
            </h4>
            <ul className="space-y-2.5 text-xs text-neutral-400">
              <li><Link to="/account" className="hover:text-white">My Account &amp; Orders</Link></li>
              <li><Link to="/cart" className="hover:text-white">Shopping Bag</Link></li>
              <li><Link to="/shop?collection=budget_friendly" className="hover:text-white">Budget-Friendly Picks</Link></li>
              <li><Link to="/shop?collection=premium" className="hover:text-white">HD Atelier Premium</Link></li>
              <li><Link to="/admin/login" className="hover:text-white">Store Admin Portal</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-[0.18em] mb-4 text-neutral-200">
              Newsletter
            </h4>
            <p className="text-xs text-neutral-400 mb-3">
              Be the first to know about new seasonal drops and member-only offers.
            </p>
            <form onSubmit={handleNewsletter} className="flex">
              <input
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="Enter your email"
                className="flex-1 bg-neutral-900 border border-neutral-700 px-3 py-2.5 text-xs text-white placeholder:text-neutral-500 focus:outline-none focus:border-white"
              />
              <button
                type="submit"
                className="bg-white text-[#0A0A0A] px-4 text-[11px] font-semibold uppercase tracking-[0.14em] hover:bg-neutral-200"
              >
                Join
              </button>
            </form>
          </div>
        </div>

        <div className="border-t border-neutral-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-neutral-500">
            <span>© {new Date().getFullYear()} HD Men&apos;s Collections. All rights reserved.</span>
            <span>Premium Style. Trusted Quality. Affordable Prices.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
