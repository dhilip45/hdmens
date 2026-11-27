import { ArrowRight, Tag, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency } from '../lib/utils';
import { api, getErrorMessage } from '../services/api';
import { Coupon } from '../types';

export function CartPage() {
  const { user } = useAuth();
  const { cart, updateItemQuantity, removeItem, applyCoupon } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [couponInput, setCouponInput] = useState('');
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [applying, setApplying] = useState(false);

  useEffect(() => {
    api.get('/coupons/active').then((res) => setCoupons(res.data.data || []));
  }, []);

  const handleApplyCoupon = async (code: string) => {
    if (!user) {
      showToast('Sign in to apply coupon codes.', 'info');
      navigate('/login?redirect=/cart');
      return;
    }
    setApplying(true);
    try {
      await applyCoupon(code);
      showToast(code ? `Coupon ${code.toUpperCase()} applied!` : 'Coupon removed.');
      setCouponInput('');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setApplying(false);
    }
  };

  if (cart.items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-5">
        <h1 className="text-3xl font-semibold">Your Shopping Bag is Empty</h1>
        <p className="text-sm text-neutral-500">
          Discover crisp shirts, tailored trousers, and modern menswear crafted for everyday confidence.
        </p>
        <Link to="/shop" className="inline-block">
          <Button>Explore Collections</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="text-3xl sm:text-4xl font-semibold mb-8">Shopping Bag ({cart.itemCount})</h1>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Line Items */}
        <div className="lg:col-span-8 divide-y divide-neutral-200 border-y border-neutral-200">
          {cart.items.map((item) => (
            <div key={item.id} className="py-6 flex gap-4 sm:gap-6">
              <Link to={`/product/${item.productSlug}`} className="w-24 sm:w-28 aspect-[3/4] bg-neutral-100 shrink-0">
                <img src={item.imageUrl} alt={item.productName} className="w-full h-full object-cover" />
              </Link>
              <div className="flex-1 flex flex-col justify-between">
                <div className="flex justify-between gap-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-neutral-500">{item.productCode} · {item.sku}</p>
                    <Link to={`/product/${item.productSlug}`} className="text-sm sm:text-base font-medium hover:underline">
                      {item.productName}
                    </Link>
                    <p className="text-xs text-neutral-600 mt-1">
                      Size: <span className="font-medium text-black">{item.size}</span> · Colour:{' '}
                      <span className="font-medium text-black">{item.colorName}</span>
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold">{formatCurrency(item.lineTotal)}</p>
                    <p className="text-[11px] text-neutral-400">{formatCurrency(item.unitPrice)} each</p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-4">
                  <div className="flex items-center border border-neutral-300 h-9">
                    <button
                      onClick={() => updateItemQuantity(item.id, item.quantity - 1)}
                      className="px-3 h-full hover:bg-neutral-100 text-xs"
                    >
                      -
                    </button>
                    <span className="px-3 text-xs font-semibold">{item.quantity}</span>
                    <button
                      onClick={() => updateItemQuantity(item.id, item.quantity + 1)}
                      disabled={item.quantity >= item.stockQuantity}
                      className="px-3 h-full hover:bg-neutral-100 text-xs disabled:opacity-40"
                    >
                      +
                    </button>
                  </div>

                  <button
                    onClick={() => removeItem(item.id)}
                    className="inline-flex items-center gap-1.5 text-xs text-neutral-500 hover:text-red-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Remove
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Summary & Coupons */}
        <div className="lg:col-span-4 space-y-6">
          <div className="border border-neutral-200 p-6 bg-[#FAFAFA] space-y-5">
            <h2 className="text-xs font-semibold uppercase tracking-[0.18em]">Order Summary</h2>

            {/* Coupon Box */}
            <div className="space-y-2.5">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="Promo code (e.g. HDWELCOME10)"
                  className="flex-1 h-10 px-3 bg-white border border-neutral-300 text-xs uppercase focus:border-black focus:outline-none"
                />
                <Button
                  size="sm"
                  disabled={applying || !couponInput.trim()}
                  onClick={() => handleApplyCoupon(couponInput)}
                >
                  Apply
                </Button>
              </div>
              {cart.appliedCoupon && (
                <div className="flex items-center justify-between text-xs bg-emerald-50 border border-emerald-200 px-3 py-2 text-emerald-800">
                  <span>Applied: <strong>{cart.appliedCoupon.code}</strong></span>
                  <button onClick={() => handleApplyCoupon('')} className="underline">Remove</button>
                </div>
              )}
              {coupons.length > 0 && (
                <div className="space-y-1 pt-1">
                  <p className="text-[10px] uppercase tracking-wider text-neutral-500">Available Offers</p>
                  <div className="flex flex-wrap gap-1.5">
                    {coupons.map((c) => (
                      <button
                        key={c.code}
                        onClick={() => handleApplyCoupon(c.code)}
                        title={c.description}
                        className="inline-flex items-center gap-1 px-2 py-1 border border-dashed border-neutral-400 bg-white text-[10px] font-semibold hover:border-black"
                      >
                        <Tag className="w-3 h-3" /> {c.code}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-2.5 text-xs border-t border-neutral-200 pt-4">
              <div className="flex justify-between">
                <span className="text-neutral-600">Subtotal</span>
                <span className="font-medium">{formatCurrency(cart.subtotal)}</span>
              </div>
              {cart.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Promo Discount</span>
                  <span>-{formatCurrency(cart.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-neutral-600">Shipping</span>
                <span className="font-medium">
                  {cart.shippingFee === 0 ? 'FREE' : formatCurrency(cart.shippingFee)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-600">Estimated GST (5%)</span>
                <span className="font-medium">{formatCurrency(cart.taxAmount)}</span>
              </div>
              <div className="flex justify-between text-sm font-semibold border-t border-neutral-200 pt-3">
                <span>Total</span>
                <span>{formatCurrency(cart.totalAmount)}</span>
              </div>
            </div>

            <Button
              onClick={() => {
                if (!user) {
                  showToast('Please sign in to proceed to checkout.', 'info');
                  navigate('/login?redirect=/checkout');
                  return;
                }
                navigate('/checkout');
              }}
              className="w-full"
            >
              Proceed to Checkout <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
