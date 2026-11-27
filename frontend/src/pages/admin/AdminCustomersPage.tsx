import { Eye, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { useToast } from '../../context/ToastContext';
import { formatCurrency, formatDate } from '../../lib/utils';
import { adminApi, getErrorMessage } from '../../services/api';

interface CustomerRow {
  id: number;
  customerCode: string;
  fullName: string;
  email: string;
  phone: string;
  status: 'active' | 'inactive';
  createdAt: string;
  orderCount: number;
  totalSpent: number;
}

interface CustomerDetail {
  id: number;
  customerCode: string;
  fullName: string;
  email: string;
  phone: string;
  status: 'active' | 'inactive';
  createdAt: string;
  addresses: Array<{ id: number; addressLine1: string; city: string; state: string; postalCode: string }>;
  orders: Array<{ id: number; orderNumber: string; totalAmount: number; orderStatus: string; createdAt: string }>;
}

export function AdminCustomersPage() {
  const { showToast } = useToast();
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [detail, setDetail] = useState<CustomerDetail | null>(null);

  const loadCustomers = async () => {
    const res = await adminApi.get('/customers', {
      params: { search: search || undefined, page, limit: 20 },
    });
    setCustomers(res.data.data.items || []);
    setTotal(res.data.data.pagination?.total || 0);
    setTotalPages(res.data.data.pagination?.totalPages || 1);
  };

  useEffect(() => {
    loadCustomers();
  }, [search, page]);

  const toggleStatus = async (customer: CustomerRow) => {
    const nextStatus = customer.status === 'active' ? 'inactive' : 'active';
    try {
      await adminApi.patch(`/customers/${customer.id}/status`, { status: nextStatus });
      showToast(`Customer ${customer.fullName} marked ${nextStatus}.`);
      loadCustomers();
      if (detail && detail.id === customer.id) {
        setDetail({ ...detail, status: nextStatus });
      }
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const viewCustomer = async (id: number) => {
    const res = await adminApi.get(`/customers/${id}`);
    setDetail(res.data.data);
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] uppercase tracking-[0.22em] text-neutral-500">Customer Directory ({total} Records)</p>
        <h1 className="text-3xl font-semibold mt-1">Customer Management</h1>
      </div>

      <div className="bg-white border border-neutral-200 p-4">
        <Input
          placeholder="Search customers by name, email, phone, or HDC code..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
      </div>

      <div className="bg-white border border-neutral-200 overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-neutral-200 bg-[#FAFAFA] text-left text-[10px] uppercase tracking-wider text-neutral-500">
              <th className="p-3.5">ID</th>
              <th className="p-3.5">Customer</th>
              <th className="p-3.5">Phone</th>
              <th className="p-3.5">Orders</th>
              <th className="p-3.5">Total Spent</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5">Joined</th>
              <th className="p-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {customers.map((c) => (
              <tr key={c.id} className="hover:bg-neutral-50">
                <td className="p-3.5 font-mono">{c.customerCode}</td>
                <td className="p-3.5">
                  <p className="font-medium">{c.fullName}</p>
                  <p className="text-neutral-500">{c.email}</p>
                </td>
                <td className="p-3.5">{c.phone}</td>
                <td className="p-3.5">{c.orderCount}</td>
                <td className="p-3.5 font-semibold">{formatCurrency(c.totalSpent)}</td>
                <td className="p-3.5">
                  <Badge variant={c.status === 'active' ? 'success' : 'danger'}>{c.status}</Badge>
                </td>
                <td className="p-3.5 text-neutral-500">{formatDate(c.createdAt)}</td>
                <td className="p-3.5 text-right space-x-2">
                  <button
                    onClick={() => viewCustomer(c.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 border border-neutral-300 hover:border-black"
                  >
                    <Eye className="w-3.5 h-3.5" /> Details
                  </button>
                  <button
                    onClick={() => toggleStatus(c)}
                    className="px-2.5 py-1 border border-neutral-300 hover:border-black"
                  >
                    {c.status === 'active' ? 'Deactivate' : 'Activate'}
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

      {detail && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-neutral-200 pb-3">
              <div>
                <p className="text-[11px] font-mono text-neutral-500">{detail.customerCode}</p>
                <h2 className="text-xl font-semibold">{detail.fullName}</h2>
              </div>
              <button onClick={() => setDetail(null)}><X className="w-5 h-5" /></button>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs bg-[#FAFAFA] p-4 border border-neutral-200">
              <div><span className="text-neutral-500 block">Email</span><strong>{detail.email}</strong></div>
              <div><span className="text-neutral-500 block">Phone</span><strong>{detail.phone}</strong></div>
              <div><span className="text-neutral-500 block">Status</span><Badge variant={detail.status === 'active' ? 'success' : 'danger'}>{detail.status}</Badge></div>
              <div><span className="text-neutral-500 block">Joined</span><strong>{formatDate(detail.createdAt)}</strong></div>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider mb-2">Saved Addresses</h3>
              {detail.addresses.length === 0 ? (
                <p className="text-xs text-neutral-500">No saved addresses.</p>
              ) : (
                <div className="space-y-2 text-xs">
                  {detail.addresses.map((a) => (
                    <div key={a.id} className="border border-neutral-200 p-2.5">
                      {a.addressLine1}, {a.city}, {a.state} - {a.postalCode}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider mb-2">Order History ({detail.orders.length})</h3>
              {detail.orders.length === 0 ? (
                <p className="text-xs text-neutral-500">No orders placed yet.</p>
              ) : (
                <div className="divide-y divide-neutral-200 text-xs">
                  {detail.orders.map((o) => (
                    <div key={o.id} className="py-2 flex justify-between">
                      <span><strong>{o.orderNumber}</strong> · {formatDate(o.createdAt)}</span>
                      <span>{formatCurrency(o.totalAmount)} · <Badge variant="outline">{o.orderStatus}</Badge></span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
