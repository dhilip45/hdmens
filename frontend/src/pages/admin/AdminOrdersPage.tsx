import { Eye, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { useToast } from '../../context/ToastContext';
import { formatCurrency, formatDate } from '../../lib/utils';
import { adminApi, getErrorMessage } from '../../services/api';
import { Order, OrderStatus } from '../../types';

const STATUSES: Array<'All' | OrderStatus> = [
  'All',
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
];

interface AdminOrderRow {
  id: number;
  orderNumber: string;
  customerCode: string;
  customerEmail: string;
  shippingName: string;
  shippingCity: string;
  totalAmount: number;
  orderStatus: OrderStatus;
  paymentMethod: string;
  paymentStatus: string;
  itemCount: number;
  createdAt: string;
}

export function AdminOrdersPage() {
  const { showToast } = useToast();
  const [orders, setOrders] = useState<AdminOrderRow[]>([]);
  const [statusFilter, setStatusFilter] = useState<'All' | OrderStatus>('All');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const loadOrders = async () => {
    const res = await adminApi.get('/admin/orders', {
      params: { status: statusFilter, search: search || undefined, page, limit: 20 },
    });
    setOrders(res.data.data.items || []);
    setTotalPages(res.data.data.pagination?.totalPages || 1);
  };

  useEffect(() => {
    loadOrders();
  }, [statusFilter, search, page]);

  const handleStatusChange = async (orderId: number, orderStatus: OrderStatus) => {
    try {
      const res = await adminApi.put(`/admin/orders/${orderId}/status`, { orderStatus });
      showToast(`Order updated to ${orderStatus}`);
      if (selectedOrder && selectedOrder.id === orderId) {
        setSelectedOrder(res.data.data);
      }
      loadOrders();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const openOrderDetail = async (orderId: number) => {
    const res = await adminApi.get(`/admin/orders/${orderId}`);
    setSelectedOrder(res.data.data);
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] uppercase tracking-[0.22em] text-neutral-500">Order Fulfillment</p>
        <h1 className="text-3xl font-semibold mt-1">Order Management</h1>
      </div>

      <div className="bg-white border border-neutral-200 p-4 flex flex-col sm:flex-row gap-4 justify-between">
        <div className="flex flex-wrap gap-1.5">
          {STATUSES.map((s) => (
            <button
              key={s}
              onClick={() => {
                setStatusFilter(s);
                setPage(1);
              }}
              className={`px-3 py-1.5 text-xs uppercase tracking-wider border ${
                statusFilter === s ? 'bg-[#0A0A0A] text-white border-[#0A0A0A]' : 'border-neutral-200 hover:border-black'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
        <div className="w-full sm:w-64">
          <Input
            placeholder="Search order # or customer..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
      </div>

      <div className="bg-white border border-neutral-200 overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-neutral-200 bg-[#FAFAFA] text-left text-[10px] uppercase tracking-wider text-neutral-500">
              <th className="p-3.5">Order #</th>
              <th className="p-3.5">Customer</th>
              <th className="p-3.5">City</th>
              <th className="p-3.5">Amount</th>
              <th className="p-3.5">Payment</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5">Date</th>
              <th className="p-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {orders.map((o) => (
              <tr key={o.id} className="hover:bg-neutral-50">
                <td className="p-3.5 font-semibold">{o.orderNumber}</td>
                <td className="p-3.5">
                  <p className="font-medium">{o.shippingName}</p>
                  <p className="text-neutral-500">{o.customerEmail}</p>
                </td>
                <td className="p-3.5">{o.shippingCity}</td>
                <td className="p-3.5 font-semibold">{formatCurrency(o.totalAmount)}</td>
                <td className="p-3.5">{o.paymentMethod} ({o.paymentStatus})</td>
                <td className="p-3.5">
                  <select
                    value={o.orderStatus}
                    onChange={(e) => handleStatusChange(o.id, e.target.value as OrderStatus)}
                    className="h-8 px-2 border border-neutral-300 bg-white text-xs"
                  >
                    {STATUSES.filter((s) => s !== 'All').map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </td>
                <td className="p-3.5 text-neutral-500">{formatDate(o.createdAt)}</td>
                <td className="p-3.5 text-right">
                  <button
                    onClick={() => openOrderDetail(o.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 border border-neutral-300 hover:border-black"
                  >
                    <Eye className="w-3.5 h-3.5" /> View
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex justify-center gap-2">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Prev</Button>
          <span className="text-xs py-2 px-3">Page {page} / {totalPages}</span>
          <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>Next</Button>
        </div>
      )}

      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-neutral-200 pb-3">
              <div>
                <h2 className="text-xl font-semibold">{selectedOrder.orderNumber}</h2>
                <p className="text-xs text-neutral-500">{formatDate(selectedOrder.createdAt)}</p>
              </div>
              <button onClick={() => setSelectedOrder(null)}><X className="w-5 h-5" /></button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-[#FAFAFA] p-4 border border-neutral-200">
              <div>
                <p className="font-semibold uppercase tracking-wider text-[10px] text-neutral-500">Shipping Address</p>
                <p className="font-medium mt-1">{selectedOrder.shippingName} ({selectedOrder.shippingPhone})</p>
                <p>{selectedOrder.shippingAddressLine1}</p>
                <p>{selectedOrder.shippingCity}, {selectedOrder.shippingState} - {selectedOrder.shippingPostalCode}</p>
              </div>
              <div>
                <p className="font-semibold uppercase tracking-wider text-[10px] text-neutral-500">Status &amp; Payment</p>
                <div className="mt-1 space-y-1">
                  <Badge variant="dark">{selectedOrder.orderStatus}</Badge>
                  <p>Method: {selectedOrder.paymentMethod} ({selectedOrder.paymentStatus})</p>
                  <p className="font-semibold">Total: {formatCurrency(selectedOrder.totalAmount)}</p>
                </div>
              </div>
            </div>

            <div className="divide-y divide-neutral-200">
              {selectedOrder.items.map((it) => (
                <div key={it.id} className="py-3 flex justify-between text-xs">
                  <div>
                    <p className="font-medium">{it.productName}</p>
                    <p className="text-neutral-500">{it.sku} · Size {it.size} · {it.colorName} × {it.quantity}</p>
                  </div>
                  <p className="font-semibold">{formatCurrency(it.totalPrice)}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
