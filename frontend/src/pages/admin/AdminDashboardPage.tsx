import { AlertTriangle, CheckCircle2, Clock, IndianRupee, Package, ShoppingCart, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '../../components/ui/Badge';
import { formatCurrency, formatDate } from '../../lib/utils';
import { adminApi } from '../../services/api';

interface DashboardData {
  metrics: {
    totalCustomers: number;
    totalProducts: number;
    totalOrders: number;
    totalRevenue: number;
    pendingOrders: number;
    completedOrders: number;
    lowStockCount: number;
  };
  lowStockProducts: Array<{
    inventoryId: number;
    variantId: number;
    productName: string;
    productCode: string;
    sku: string;
    size: string;
    colorName: string;
    stockQuantity: number;
    lowStockThreshold: number;
  }>;
  recentOrders: Array<{
    id: number;
    orderNumber: string;
    customerName: string;
    customerEmail: string;
    totalAmount: number;
    orderStatus: string;
    paymentMethod: string;
    createdAt: string;
  }>;
  salesOverview: Array<{
    date: string;
    orders: number;
    revenue: number;
  }>;
}

export function AdminDashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi
      .get('/admin/dashboard')
      .then((res) => setData(res.data.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return <div className="py-12 text-sm text-neutral-500">Loading store telemetry...</div>;
  }

  const m = data.metrics;
  const maxRevenue = Math.max(1, ...data.salesOverview.map((d) => d.revenue));

  const KPI_CARDS = [
    { label: 'Total Revenue', value: formatCurrency(m.totalRevenue), icon: IndianRupee },
    { label: 'Total Orders', value: String(m.totalOrders), icon: ShoppingCart },
    { label: 'Total Customers', value: String(m.totalCustomers), icon: Users },
    { label: 'Active Products', value: String(m.totalProducts), icon: Package },
    { label: 'Pending Orders', value: String(m.pendingOrders), icon: Clock },
    { label: 'Completed Orders', value: String(m.completedOrders), icon: CheckCircle2 },
    { label: 'Low-Stock Alerts', value: String(m.lowStockCount), icon: AlertTriangle },
  ];

  return (
    <div className="space-y-8">
      <div>
        <p className="text-[11px] uppercase tracking-[0.22em] text-neutral-500">Store Overview</p>
        <h1 className="text-3xl font-semibold mt-1">Executive Dashboard</h1>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 gap-4">
        {KPI_CARDS.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="bg-white border border-neutral-200 p-4 space-y-2">
              <div className="flex items-center justify-between text-neutral-500">
                <span className="text-[10px] uppercase tracking-wider font-semibold">{card.label}</span>
                <Icon className="w-4 h-4" />
              </div>
              <p className="text-xl sm:text-2xl font-semibold">{card.value}</p>
            </div>
          );
        })}
      </div>

      {/* Sales Overview Chart */}
      <div className="bg-white border border-neutral-200 p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-lg font-semibold">Sales Overview (Last 35 Days)</h2>
            <p className="text-xs text-neutral-500">Daily revenue and order volume from MySQL</p>
          </div>
        </div>

        {data.salesOverview.length === 0 ? (
          <p className="text-xs text-neutral-500 py-8">No recent order data to plot.</p>
        ) : (
          <div className="h-56 flex items-end gap-1.5 sm:gap-2 border-b border-l border-neutral-200 pt-6 px-3 pb-1 overflow-x-auto">
            {data.salesOverview.map((point) => {
              const heightPct = Math.max(8, Math.round((point.revenue / maxRevenue) * 100));
              return (
                <div
                  key={point.date}
                  className="flex-1 min-w-[20px] flex flex-col items-center justify-end h-full group relative"
                >
                  <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute -top-2 bg-[#0A0A0A] text-white text-[10px] px-2 py-1 whitespace-nowrap z-10 pointer-events-none">
                    {point.date}: {formatCurrency(point.revenue)} ({point.orders} orders)
                  </div>
                  <div
                    className="w-full max-w-[28px] bg-[#0A0A0A] group-hover:bg-neutral-600 transition-colors"
                    style={{ height: `${heightPct}%` }}
                  />
                  <span className="text-[9px] text-neutral-400 mt-1.5 rotate-0 truncate w-full text-center">
                    {point.date.slice(5)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recent Orders */}
        <div className="lg:col-span-7 bg-white border border-neutral-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">Recent Orders</h2>
            <Link to="/admin/orders" className="text-xs underline">Manage All</Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-neutral-200 text-left text-[10px] uppercase tracking-wider text-neutral-500">
                  <th className="py-2.5">Order #</th>
                  <th className="py-2.5">Customer</th>
                  <th className="py-2.5">Total</th>
                  <th className="py-2.5">Status</th>
                  <th className="py-2.5">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {data.recentOrders.map((o) => (
                  <tr key={o.id}>
                    <td className="py-2.5 font-semibold">{o.orderNumber}</td>
                    <td className="py-2.5">{o.customerName}</td>
                    <td className="py-2.5 font-medium">{formatCurrency(o.totalAmount)}</td>
                    <td className="py-2.5">
                      <Badge variant={o.orderStatus === 'Delivered' ? 'success' : o.orderStatus === 'Cancelled' ? 'danger' : 'outline'}>
                        {o.orderStatus}
                      </Badge>
                    </td>
                    <td className="py-2.5 text-neutral-500">{formatDate(o.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Low Stock Products */}
        <div className="lg:col-span-5 bg-white border border-neutral-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">Low-Stock Alerts</h2>
            <Link to="/admin/inventory" className="text-xs underline">Update Stock</Link>
          </div>
          <div className="space-y-3">
            {data.lowStockProducts.length === 0 ? (
              <p className="text-xs text-neutral-500">All SKUs are healthy.</p>
            ) : (
              data.lowStockProducts.map((item) => (
                <div key={item.variantId} className="flex items-center justify-between border-b border-neutral-100 pb-2.5 text-xs">
                  <div>
                    <p className="font-medium">{item.productName}</p>
                    <p className="text-neutral-500">{item.sku} · Size {item.size} · {item.colorName}</p>
                  </div>
                  <Badge variant="danger">{item.stockQuantity} left</Badge>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
