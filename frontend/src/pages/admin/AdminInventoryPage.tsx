import { Save } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { useToast } from '../../context/ToastContext';
import { adminApi, getErrorMessage } from '../../services/api';

interface InventoryRow {
  inventoryId: number;
  variantId: number;
  productId: number;
  productCode: string;
  productName: string;
  categoryName: string;
  sku: string;
  size: string;
  colorName: string;
  colorHex: string;
  stockQuantity: number;
  lowStockThreshold: number;
  isLowStock: boolean;
}

export function AdminInventoryPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState<InventoryRow[]>([]);
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [draftStock, setDraftStock] = useState<Record<number, number>>({});

  const loadInventory = async () => {
    const res = await adminApi.get('/admin/inventory', {
      params: { lowStockOnly: lowStockOnly ? 'true' : undefined, search: search || undefined, page, limit: 25 },
    });
    const list: InventoryRow[] = res.data.data.items || [];
    setItems(list);
    setTotalPages(res.data.data.pagination?.totalPages || 1);
    const map: Record<number, number> = {};
    list.forEach((r) => {
      map[r.variantId] = r.stockQuantity;
    });
    setDraftStock(map);
  };

  useEffect(() => {
    loadInventory();
  }, [lowStockOnly, search, page]);

  const handleSave = async (variantId: number) => {
    try {
      await adminApi.put(`/admin/inventory/${variantId}`, {
        stockQuantity: draftStock[variantId] ?? 0,
      });
      showToast('SKU inventory updated.');
      loadInventory();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] uppercase tracking-[0.22em] text-neutral-500">Size &amp; Colour SKU Control</p>
        <h1 className="text-3xl font-semibold mt-1">Inventory Management</h1>
      </div>

      <div className="bg-white border border-neutral-200 p-4 flex flex-col sm:flex-row gap-4 items-center justify-between">
        <div className="w-full sm:w-80">
          <Input
            placeholder="Search by SKU, product name, or code..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
          <input
            type="checkbox"
            checked={lowStockOnly}
            onChange={(e) => {
              setLowStockOnly(e.target.checked);
              setPage(1);
            }}
            className="accent-black"
          />
          Show Low-Stock Alerts Only
        </label>
      </div>

      <div className="bg-white border border-neutral-200 overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-neutral-200 bg-[#FAFAFA] text-left text-[10px] uppercase tracking-wider text-neutral-500">
              <th className="p-3.5">SKU</th>
              <th className="p-3.5">Product</th>
              <th className="p-3.5">Size</th>
              <th className="p-3.5">Colour</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5">Available Stock</th>
              <th className="p-3.5 text-right">Update</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {items.map((item) => (
              <tr key={item.variantId} className="hover:bg-neutral-50">
                <td className="p-3.5 font-mono font-medium">{item.sku}</td>
                <td className="p-3.5">
                  <p className="font-medium">{item.productName}</p>
                  <p className="text-neutral-500">{item.categoryName} · {item.productCode}</p>
                </td>
                <td className="p-3.5 font-semibold">{item.size}</td>
                <td className="p-3.5">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full border border-neutral-300" style={{ backgroundColor: item.colorHex }} />
                    {item.colorName}
                  </div>
                </td>
                <td className="p-3.5">
                  <Badge variant={item.stockQuantity === 0 ? 'danger' : item.isLowStock ? 'warning' : 'success'}>
                    {item.stockQuantity === 0 ? 'Out of Stock' : item.isLowStock ? 'Low Stock' : 'Healthy'}
                  </Badge>
                </td>
                <td className="p-3.5">
                  <input
                    type="number"
                    min={0}
                    value={draftStock[item.variantId] ?? item.stockQuantity}
                    onChange={(e) =>
                      setDraftStock({ ...draftStock, [item.variantId]: Number(e.target.value) })
                    }
                    className="w-24 h-8 px-2 border border-neutral-300 text-xs"
                  />
                </td>
                <td className="p-3.5 text-right">
                  <Button size="sm" variant="outline" onClick={() => handleSave(item.variantId)}>
                    <Save className="w-3.5 h-3.5" /> Save
                  </Button>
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
    </div>
  );
}
