import { CheckCircle2, Heart, KeyRound, LogOut, MapPin, Package, Plus, Trash2, User } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency, formatDate } from '../lib/utils';
import { api, getErrorMessage } from '../services/api';
import { Address, Order, OrderStatus } from '../types';

const TRACK_STEPS: OrderStatus[] = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered'];

export function AccountPage() {
  const { user, logout, refreshProfile, wishlistItems, toggleWishlist } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'profile';

  const [profileForm, setProfileForm] = useState({ fullName: '', phone: '' });
  const [orders, setOrders] = useState<Order[]>([]);
  const [trackedOrder, setTrackedOrder] = useState<Order | null>(null);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [showNewAddress, setShowNewAddress] = useState(false);
  const [addrForm, setAddrForm] = useState({
    fullName: '',
    phone: '',
    addressLine1: '',
    addressLine2: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
    addressType: 'home' as 'home' | 'work' | 'other',
    isDefault: false,
  });
  const [pwdForm, setPwdForm] = useState({ currentPassword: '', newPassword: '' });

  useEffect(() => {
    if (!user) {
      navigate('/login?redirect=/account');
      return;
    }
    setProfileForm({ fullName: user.fullName, phone: user.phone });
    api.get('/orders').then((res) => {
      const list = res.data.data || [];
      setOrders(list);
      if (list.length > 0 && !trackedOrder) setTrackedOrder(list[0]);
    });
    api.get('/auth/addresses').then((res) => setAddresses(res.data.data || []));
  }, [user, navigate]);

  if (!user) return null;

  const setTab = (tab: string) => setSearchParams({ tab });

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.put('/auth/profile', profileForm);
      await refreshProfile();
      showToast('Profile updated.');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/auth/addresses', addrForm);
      const res = await api.get('/auth/addresses');
      setAddresses(res.data.data || []);
      setShowNewAddress(false);
      setAddrForm({
        fullName: '',
        phone: '',
        addressLine1: '',
        addressLine2: '',
        city: '',
        state: '',
        postalCode: '',
        country: 'India',
        addressType: 'home',
        isDefault: false,
      });
      showToast('Address saved.');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleDeleteAddress = async (id: number) => {
    try {
      const res = await api.delete(`/auth/addresses/${id}`);
      setAddresses(res.data.data || []);
      showToast('Address removed.');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.put('/auth/change-password', pwdForm);
      setPwdForm({ currentPassword: '', newPassword: '' });
      showToast('Password updated successfully.');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-200 pb-6 mb-8">
        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-neutral-500">
            Customer ID: {user.customerCode}
          </p>
          <h1 className="text-3xl font-semibold mt-1">Welcome, {user.fullName}</h1>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={async () => {
            await logout();
            navigate('/');
          }}
        >
          <LogOut className="w-3.5 h-3.5" /> Sign Out
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Tabs Nav */}
        <aside className="lg:col-span-3 space-y-1">
          {[
            { id: 'profile', label: 'My Profile', icon: User },
            { id: 'orders', label: `My Orders (${orders.length})`, icon: Package },
            { id: 'wishlist', label: `Wishlist (${wishlistItems.length})`, icon: Heart },
            { id: 'addresses', label: 'Saved Addresses', icon: MapPin },
            { id: 'password', label: 'Change Password', icon: KeyRound },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 text-xs font-semibold uppercase tracking-[0.12em] border text-left transition-colors ${
                  activeTab === item.id
                    ? 'bg-[#0A0A0A] text-white border-[#0A0A0A]'
                    : 'bg-white text-neutral-700 border-neutral-200 hover:border-black'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </button>
            );
          })}
        </aside>

        {/* Tab Content */}
        <div className="lg:col-span-9">
          {activeTab === 'profile' && (
            <div className="border border-neutral-200 p-6 sm:p-8 space-y-6">
              <h2 className="text-xl font-semibold">Profile Details</h2>
              <form onSubmit={handleProfileSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-xl">
                <div>
                  <label className="text-xs uppercase tracking-wider text-neutral-500 block mb-1">Full Name</label>
                  <Input
                    required
                    value={profileForm.fullName}
                    onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-xs uppercase tracking-wider text-neutral-500 block mb-1">Phone</label>
                  <Input
                    required
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs uppercase tracking-wider text-neutral-500 block mb-1">Email</label>
                  <Input disabled value={user.email} />
                </div>
                <div>
                  <Button type="submit">Save Profile</Button>
                </div>
              </form>
            </div>
          )}

          {activeTab === 'orders' && (
            <div className="space-y-6">
              {/* Order Tracking Timeline */}
              {trackedOrder && (
                <div className="border border-neutral-200 p-6 bg-[#FAFAFA] space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-[11px] uppercase tracking-wider text-neutral-500">Order Tracking</p>
                      <h3 className="text-lg font-semibold">{trackedOrder.orderNumber}</h3>
                    </div>
                    <Badge variant={trackedOrder.orderStatus === 'Cancelled' ? 'danger' : 'dark'}>
                      {trackedOrder.orderStatus}
                    </Badge>
                  </div>

                  {trackedOrder.orderStatus === 'Cancelled' ? (
                    <p className="text-xs text-red-600">This order was cancelled and inventory has been released.</p>
                  ) : (
                    <div className="grid grid-cols-5 gap-2 pt-2">
                      {TRACK_STEPS.map((step, idx) => {
                        const currentIdx = TRACK_STEPS.indexOf(trackedOrder.orderStatus);
                        const reached = idx <= currentIdx;
                        return (
                          <div key={step} className="flex flex-col items-center text-center gap-1.5">
                            <div
                              className={`w-7 h-7 rounded-full flex items-center justify-center text-xs border ${
                                reached
                                  ? 'bg-[#0A0A0A] text-white border-[#0A0A0A]'
                                  : 'bg-white text-neutral-400 border-neutral-300'
                              }`}
                            >
                              {reached ? <CheckCircle2 className="w-4 h-4" /> : idx + 1}
                            </div>
                            <span className={`text-[10px] uppercase tracking-wider ${reached ? 'font-semibold text-black' : 'text-neutral-400'}`}>
                              {step}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {orders.length === 0 ? (
                <div className="border border-neutral-200 p-10 text-center space-y-4">
                  <p className="text-sm text-neutral-600">You have not placed any orders yet.</p>
                  <Link to="/shop"><Button>Start Shopping</Button></Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {orders.map((order) => (
                    <div key={order.id} className="border border-neutral-200 p-5 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-100 pb-3">
                        <div className="text-xs space-y-0.5">
                          <p className="font-semibold text-sm">{order.orderNumber}</p>
                          <p className="text-neutral-500">Placed on {formatDate(order.createdAt)} · {order.paymentMethod}</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-semibold">{formatCurrency(order.totalAmount)}</span>
                          <Badge variant={order.orderStatus === 'Delivered' ? 'success' : order.orderStatus === 'Cancelled' ? 'danger' : 'outline'}>
                            {order.orderStatus}
                          </Badge>
                          <Button size="sm" variant="outline" onClick={() => setTrackedOrder(order)}>
                            Track
                          </Button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {order.items.map((item) => (
                          <div key={item.id} className="flex gap-3 text-xs">
                            <img
                              src={item.imageUrl || 'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=300&q=80'}
                              alt={item.productName}
                              className="w-12 h-16 object-cover bg-neutral-100"
                            />
                            <div>
                              <p className="font-medium">{item.productName}</p>
                              <p className="text-neutral-500">Size: {item.size} · {item.colorName} × {item.quantity}</p>
                              <p className="font-semibold mt-0.5">{formatCurrency(item.totalPrice)}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'wishlist' && (
            <div className="border border-neutral-200 p-6">
              <h2 className="text-xl font-semibold mb-6">My Wishlist</h2>
              {wishlistItems.length === 0 ? (
                <p className="text-sm text-neutral-500">No items saved in your wishlist yet.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {wishlistItems.map((item) => (
                    <div key={item.id} className="border border-neutral-200 p-3 flex flex-col justify-between gap-3">
                      <Link to={`/product/${item.slug}`}>
                        <img src={item.primaryImage} alt={item.name} className="w-full aspect-[3/4] object-cover mb-2" />
                        <p className="text-sm font-medium line-clamp-1">{item.name}</p>
                        <p className="text-xs font-semibold mt-1">{formatCurrency(item.sellingPrice)}</p>
                      </Link>
                      <div className="flex gap-2">
                        <Link to={`/product/${item.slug}`} className="flex-1">
                          <Button size="sm" className="w-full">Select Size</Button>
                        </Link>
                        <button
                          onClick={() => toggleWishlist(item.id)}
                          className="px-3 border border-neutral-300 hover:border-red-600 hover:text-red-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'addresses' && (
            <div className="border border-neutral-200 p-6 space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold">Saved Addresses</h2>
                <Button size="sm" onClick={() => setShowNewAddress((v) => !v)}>
                  <Plus className="w-3.5 h-3.5" /> Add Address
                </Button>
              </div>

              {showNewAddress && (
                <form onSubmit={handleAddAddress} className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 bg-[#FAFAFA] border border-neutral-200">
                  <Input required placeholder="Full Name" value={addrForm.fullName} onChange={(e) => setAddrForm({ ...addrForm, fullName: e.target.value })} />
                  <Input required placeholder="Phone" value={addrForm.phone} onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })} />
                  <Input required className="sm:col-span-2" placeholder="Address Line 1" value={addrForm.addressLine1} onChange={(e) => setAddrForm({ ...addrForm, addressLine1: e.target.value })} />
                  <Input className="sm:col-span-2" placeholder="Address Line 2 (Optional)" value={addrForm.addressLine2} onChange={(e) => setAddrForm({ ...addrForm, addressLine2: e.target.value })} />
                  <Input required placeholder="City" value={addrForm.city} onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })} />
                  <Input required placeholder="State" value={addrForm.state} onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })} />
                  <Input required placeholder="Postal Code" value={addrForm.postalCode} onChange={(e) => setAddrForm({ ...addrForm, postalCode: e.target.value })} />
                  <label className="flex items-center gap-2 text-xs">
                    <input type="checkbox" checked={addrForm.isDefault} onChange={(e) => setAddrForm({ ...addrForm, isDefault: e.target.checked })} className="accent-black" />
                    Set as default address
                  </label>
                  <div className="sm:col-span-2">
                    <Button type="submit" size="sm">Save Address</Button>
                  </div>
                </form>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {addresses.map((addr) => (
                  <div key={addr.id} className="border border-neutral-200 p-4 text-xs space-y-1.5 relative">
                    <div className="flex items-center justify-between">
                      <Badge variant={addr.isDefault ? 'dark' : 'outline'}>{addr.addressType}</Badge>
                      <button onClick={() => handleDeleteAddress(addr.id)} className="text-neutral-400 hover:text-red-600">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="font-semibold text-sm pt-1">{addr.fullName}</p>
                    <p className="text-neutral-600">{addr.addressLine1}</p>
                    <p className="text-neutral-600">{addr.city}, {addr.state} - {addr.postalCode}</p>
                    <p className="text-neutral-500">{addr.phone}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'password' && (
            <div className="border border-neutral-200 p-6 sm:p-8 space-y-5 max-w-lg">
              <h2 className="text-xl font-semibold">Change Password</h2>
              <form onSubmit={handleChangePassword} className="space-y-4">
                <Input
                  type="password"
                  required
                  placeholder="Current Password"
                  value={pwdForm.currentPassword}
                  onChange={(e) => setPwdForm({ ...pwdForm, currentPassword: e.target.value })}
                />
                <Input
                  type="password"
                  required
                  minLength={8}
                  placeholder="New Password (min 8 chars)"
                  value={pwdForm.newPassword}
                  onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })}
                />
                <Button type="submit">Update Password</Button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
