import { Banknote, CheckCircle2, CreditCard, Lock, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency } from '../lib/utils';
import { api, getErrorMessage } from '../services/api';
import { Address, Order } from '../types';

export function CheckoutPage() {
  const { user } = useAuth();
  const { cart, buyNowItem, setBuyNowItem, refreshCart } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isBuyNow = searchParams.get('mode') === 'buynow' && Boolean(buyNowItem);

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<number | 'new'>('new');
  const [paymentMethod, setPaymentMethod] = useState<'COD' | 'ONLINE'>('COD');
  const [notes, setNotes] = useState('');
  const [placing, setPlacing] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  const [newAddress, setNewAddress] = useState({
    fullName: user?.fullName || '',
    phone: user?.phone || '',
    addressLine1: '',
    addressLine2: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
    addressType: 'home' as 'home' | 'work' | 'other',
    isDefault: true,
  });

  useEffect(() => {
    if (!user) {
      navigate('/login?redirect=/checkout');
      return;
    }
    api.get('/auth/addresses').then((res) => {
      const list: Address[] = res.data.data || [];
      setAddresses(list);
      if (list.length > 0) {
        const def = list.find((a) => a.isDefault) || list[0];
        setSelectedAddressId(def.id);
      }
    });
  }, [user, navigate]);

  const subtotal = isBuyNow && buyNowItem
    ? buyNowItem.unitPrice * buyNowItem.quantity
    : cart.subtotal;
  const discountAmount = isBuyNow ? 0 : cart.discountAmount;
  const taxableBase = Math.max(0, subtotal - discountAmount);
  const shippingFee = taxableBase >= 999 ? 0 : 79;
  const taxAmount = Number((taxableBase * 0.05).toFixed(2));
  const totalAmount = Number((taxableBase + shippingFee + taxAmount).toFixed(2));

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setPlacing(true);
    try {
      const payload: Record<string, unknown> = {
        paymentMethod,
        notes: notes || undefined,
      };
      if (selectedAddressId === 'new') {
        payload.shippingAddress = newAddress;
      } else {
        payload.addressId = selectedAddressId;
      }
      if (isBuyNow && buyNowItem) {
        payload.directItems = [
          {
            productId: buyNowItem.productId,
            variantId: buyNowItem.variantId,
            quantity: buyNowItem.quantity,
          },
        ];
      }

      const res = await api.post('/orders', payload);
      setConfirmedOrder(res.data.data);
      if (isBuyNow) {
        setBuyNowItem(null);
      } else {
        await refreshCart();
      }
      showToast('Order placed successfully!');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setPlacing(false);
    }
  };

  if (confirmedOrder) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <div className="border border-neutral-200 p-8 sm:p-10 bg-white text-center space-y-5">
          <CheckCircle2 className="w-14 h-14 text-emerald-600 mx-auto" />
          <div>
            <p className="text-[11px] uppercase tracking-[0.24em] text-neutral-500">Order Confirmed</p>
            <h1 className="text-3xl font-semibold mt-1">Thank You, {confirmedOrder.shippingName}</h1>
            <p className="text-sm text-neutral-600 mt-2">
              Order <strong className="text-black">{confirmedOrder.orderNumber}</strong> has been placed
              and inventory has been reserved.
            </p>
          </div>

          <div className="bg-[#FAFAFA] border border-neutral-200 p-4 text-left text-xs space-y-2">
            <div className="flex justify-between">
              <span className="text-neutral-500">Payment Method</span>
              <span className="font-semibold">
                {confirmedOrder.paymentMethod === 'COD' ? 'Cash on Delivery' : 'Online Payment (Ready)'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-500">Total Paid / Payable</span>
              <span className="font-semibold">{formatCurrency(confirmedOrder.totalAmount)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-500">Deliver To</span>
              <span className="font-medium text-right">
                {confirmedOrder.shippingAddressLine1}, {confirmedOrder.shippingCity} - {confirmedOrder.shippingPostalCode}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link to="/account?tab=orders">
              <Button>Track My Order</Button>
            </Link>
            <Link to="/shop">
              <Button variant="outline">Continue Shopping</Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!isBuyNow && cart.items.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-semibold">Nothing to Checkout</h1>
        <Link to="/shop"><Button>Browse Store</Button></Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="text-3xl sm:text-4xl font-semibold mb-8">Checkout</h1>

      <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7 space-y-8">
          {/* Delivery Address */}
          <div className="border border-neutral-200 p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-[0.18em]">1. Delivery Address</h2>
              {addresses.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedAddressId('new')}
                  className="inline-flex items-center gap-1 text-xs underline"
                >
                  <Plus className="w-3.5 h-3.5" /> Add New Address
                </button>
              )}
            </div>

            {addresses.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {addresses.map((addr) => (
                  <label
                    key={addr.id}
                    className={`border p-4 cursor-pointer text-xs space-y-1 ${
                      selectedAddressId === addr.id
                        ? 'border-[#0A0A0A] bg-[#FAFAFA]'
                        : 'border-neutral-200 hover:border-neutral-400'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold uppercase tracking-wider">{addr.addressType}</span>
                      <input
                        type="radio"
                        name="addressId"
                        checked={selectedAddressId === addr.id}
                        onChange={() => setSelectedAddressId(addr.id)}
                        className="accent-black"
                      />
                    </div>
                    <p className="font-semibold text-black">{addr.fullName}</p>
                    <p className="text-neutral-600">{addr.addressLine1}</p>
                    <p className="text-neutral-600">{addr.city}, {addr.state} - {addr.postalCode}</p>
                    <p className="text-neutral-500">{addr.phone}</p>
                  </label>
                ))}
              </div>
            )}

            {selectedAddressId === 'new' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <Input
                  required
                  placeholder="Recipient Full Name"
                  value={newAddress.fullName}
                  onChange={(e) => setNewAddress({ ...newAddress, fullName: e.target.value })}
                />
                <Input
                  required
                  placeholder="Phone Number"
                  value={newAddress.phone}
                  onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })}
                />
                <Input
                  required
                  className="sm:col-span-2"
                  placeholder="House / Street / Building"
                  value={newAddress.addressLine1}
                  onChange={(e) => setNewAddress({ ...newAddress, addressLine1: e.target.value })}
                />
                <Input
                  className="sm:col-span-2"
                  placeholder="Landmark / Locality (Optional)"
                  value={newAddress.addressLine2}
                  onChange={(e) => setNewAddress({ ...newAddress, addressLine2: e.target.value })}
                />
                <Input
                  required
                  placeholder="City"
                  value={newAddress.city}
                  onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                />
                <Input
                  required
                  placeholder="State"
                  value={newAddress.state}
                  onChange={(e) => setNewAddress({ ...newAddress, state: e.target.value })}
                />
                <Input
                  required
                  placeholder="PIN / Postal Code"
                  value={newAddress.postalCode}
                  onChange={(e) => setNewAddress({ ...newAddress, postalCode: e.target.value })}
                />
                <select
                  value={newAddress.addressType}
                  onChange={(e) =>
                    setNewAddress({ ...newAddress, addressType: e.target.value as 'home' | 'work' | 'other' })
                  }
                  className="h-11 px-3 border border-neutral-300 bg-white text-sm"
                >
                  <option value="home">Home</option>
                  <option value="work">Work</option>
                  <option value="other">Other</option>
                </select>
              </div>
            )}
          </div>

          {/* Payment Method */}
          <div className="border border-neutral-200 p-6 space-y-4">
            <h2 className="text-xs font-semibold uppercase tracking-[0.18em]">2. Payment Method</h2>

            <label
              className={`flex items-start gap-3 border p-4 cursor-pointer ${
                paymentMethod === 'COD' ? 'border-[#0A0A0A] bg-[#FAFAFA]' : 'border-neutral-200'
              }`}
            >
              <input
                type="radio"
                name="paymentMethod"
                checked={paymentMethod === 'COD'}
                onChange={() => setPaymentMethod('COD')}
                className="mt-1 accent-black"
              />
              <div className="flex-1">
                <div className="flex items-center gap-2 font-semibold text-sm">
                  <Banknote className="w-4 h-4" /> Cash on Delivery (COD)
                </div>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Pay in cash or UPI directly to the courier partner upon delivery.
                </p>
              </div>
            </label>

            <label
              className={`flex items-start gap-3 border p-4 cursor-pointer ${
                paymentMethod === 'ONLINE' ? 'border-[#0A0A0A] bg-[#FAFAFA]' : 'border-neutral-200'
              }`}
            >
              <input
                type="radio"
                name="paymentMethod"
                checked={paymentMethod === 'ONLINE'}
                onChange={() => setPaymentMethod('ONLINE')}
                className="mt-1 accent-black"
              />
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 font-semibold text-sm">
                    <CreditCard className="w-4 h-4" /> Online Payment (UPI / Cards / NetBanking)
                  </span>
                  <span className="text-[10px] uppercase tracking-wider bg-neutral-200 px-2 py-0.5 font-semibold">
                    Gateway Ready
                  </span>
                </div>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Pre-configured payment adapter ready for Razorpay/Stripe keys in production.
                </p>
              </div>
            </label>

            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Delivery instructions (optional)..."
              className="w-full p-3 border border-neutral-300 text-xs focus:border-black focus:outline-none"
            />
          </div>
        </div>

        {/* Order Summary */}
        <div className="lg:col-span-5">
          <div className="border border-neutral-200 p-6 bg-[#FAFAFA] space-y-5 sticky top-24">
            <h2 className="text-xs font-semibold uppercase tracking-[0.18em]">Order Summary</h2>

            <div className="divide-y divide-neutral-200 max-h-72 overflow-y-auto">
              {isBuyNow && buyNowItem ? (
                <div className="py-3 flex gap-3">
                  <img src={buyNowItem.imageUrl} alt={buyNowItem.productName} className="w-16 h-20 object-cover bg-neutral-100" />
                  <div className="flex-1 text-xs">
                    <p className="font-medium">{buyNowItem.productName}</p>
                    <p className="text-neutral-500">Size: {buyNowItem.size} · {buyNowItem.colorName} × {buyNowItem.quantity}</p>
                    <p className="font-semibold mt-1">{formatCurrency(buyNowItem.unitPrice * buyNowItem.quantity)}</p>
                  </div>
                </div>
              ) : (
                cart.items.map((item) => (
                  <div key={item.id} className="py-3 flex gap-3">
                    <img src={item.imageUrl} alt={item.productName} className="w-16 h-20 object-cover bg-neutral-100" />
                    <div className="flex-1 text-xs">
                      <p className="font-medium">{item.productName}</p>
                      <p className="text-neutral-500">Size: {item.size} · {item.colorName} × {item.quantity}</p>
                      <p className="font-semibold mt-1">{formatCurrency(item.lineTotal)}</p>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="space-y-2 text-xs border-t border-neutral-200 pt-4">
              <div className="flex justify-between">
                <span className="text-neutral-600">Subtotal</span>
                <span>{formatCurrency(subtotal)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Promo Discount</span>
                  <span>-{formatCurrency(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-neutral-600">Shipping</span>
                <span>{shippingFee === 0 ? 'FREE' : formatCurrency(shippingFee)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-600">GST (5%)</span>
                <span>{formatCurrency(taxAmount)}</span>
              </div>
              <div className="flex justify-between text-base font-semibold border-t border-neutral-200 pt-3">
                <span>Payable Total</span>
                <span>{formatCurrency(totalAmount)}</span>
              </div>
            </div>

            <Button type="submit" disabled={placing} className="w-full h-12">
              <Lock className="w-3.5 h-3.5" />
              {placing ? 'Confirming Order...' : `Place Order (${formatCurrency(totalAmount)})`}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
