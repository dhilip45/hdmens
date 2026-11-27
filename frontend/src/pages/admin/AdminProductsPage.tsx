import { Edit2, FolderPlus, Plus, Trash2, Upload, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { useToast } from '../../context/ToastContext';
import { formatCurrency } from '../../lib/utils';
import { adminApi, api, getErrorMessage } from '../../services/api';
import { Category, Product } from '../../types';

interface VariantFormRow {
  sku: string;
  size: string;
  colorName: string;
  colorHex: string;
  additionalPrice: number;
  stockQuantity: number;
  lowStockThreshold: number;
}

export function AdminProductsPage() {
  const { showToast } = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const [showProductModal, setShowProductModal] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showCatModal, setShowCatModal] = useState(false);
  const [catForm, setCatForm] = useState({ name: '', description: '', imageUrl: '' });
  const [uploading, setUploading] = useState(false);

  const [form, setForm] = useState({
    categoryId: 1,
    productCode: '',
    name: '',
    brand: "HD Men's Collections",
    shortDescription: '',
    description: '',
    materialInfo: '100% Combed Cotton',
    fitType: 'Tailored Fit',
    originalPrice: 1499,
    sellingPrice: 899,
    imageUrl: '',
    isNewArrival: true,
    isTrending: false,
    isBestSeller: false,
    isBudgetFriendly: false,
    isPremium: false,
    isSeasonalOffer: false,
    isFeatured: false,
    isActive: true,
    variants: [
      { sku: '', size: 'M', colorName: 'Charcoal Black', colorHex: '#1C1C1C', additionalPrice: 0, stockQuantity: 25, lowStockThreshold: 8 },
      { sku: '', size: 'L', colorName: 'Charcoal Black', colorHex: '#1C1C1C', additionalPrice: 0, stockQuantity: 25, lowStockThreshold: 8 },
    ] as VariantFormRow[],
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [prodRes, catRes] = await Promise.all([
        api.get('/products', { params: { search: search || undefined, page, limit: 15, includeInactive: 'true' } }),
        api.get('/categories?includeInactive=true'),
      ]);
      setProducts(prodRes.data.data.items || []);
      setTotalPages(prodRes.data.data.pagination?.totalPages || 1);
      setCategories(catRes.data.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [search, page]);

  const openNewProduct = () => {
    const code = `HDM-${Math.floor(100 + Math.random() * 900)}`;
    setEditingId(null);
    setForm({
      categoryId: categories[0]?.id || 1,
      productCode: code,
      name: '',
      brand: "HD Men's Collections",
      shortDescription: '',
      description: '',
      materialInfo: '100% Combed Cotton',
      fitType: 'Tailored Fit',
      originalPrice: 1499,
      sellingPrice: 899,
      imageUrl: 'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=900&q=80',
      isNewArrival: true,
      isTrending: false,
      isBestSeller: false,
      isBudgetFriendly: false,
      isPremium: false,
      isSeasonalOffer: false,
      isFeatured: false,
      isActive: true,
      variants: [
        { sku: `${code}-M-BLK`, size: 'M', colorName: 'Charcoal Black', colorHex: '#1C1C1C', additionalPrice: 0, stockQuantity: 25, lowStockThreshold: 8 },
        { sku: `${code}-L-BLK`, size: 'L', colorName: 'Charcoal Black', colorHex: '#1C1C1C', additionalPrice: 0, stockQuantity: 25, lowStockThreshold: 8 },
      ],
    });
    setShowProductModal(true);
  };

  const openEditProduct = async (productId: number) => {
    const res = await api.get(`/products/${productId}`);
    const p: Product = res.data.data;
    setEditingId(p.id);
    setForm({
      categoryId: p.categoryId,
      productCode: p.productCode,
      name: p.name,
      brand: p.brand,
      shortDescription: p.shortDescription || '',
      description: p.description || '',
      materialInfo: p.materialInfo || '',
      fitType: p.fitType || '',
      originalPrice: p.originalPrice,
      sellingPrice: p.sellingPrice,
      imageUrl: p.images?.[0]?.imageUrl || '',
      isNewArrival: p.isNewArrival,
      isTrending: p.isTrending,
      isBestSeller: p.isBestSeller,
      isBudgetFriendly: p.isBudgetFriendly,
      isPremium: p.isPremium,
      isSeasonalOffer: p.isSeasonalOffer,
      isFeatured: p.isFeatured,
      isActive: p.isActive,
      variants: p.variants.map((v) => ({
        sku: v.sku,
        size: v.size,
        colorName: v.colorName,
        colorHex: v.colorHex,
        additionalPrice: v.additionalPrice,
        stockQuantity: v.stockQuantity,
        lowStockThreshold: v.lowStockThreshold || 8,
      })),
    });
    setShowProductModal(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('image', file);
    setUploading(true);
    try {
      const res = await adminApi.post('/products/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setForm((prev) => ({ ...prev, imageUrl: res.data.data.imageUrl }));
      showToast('Product image uploaded.');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        ...form,
        images: form.imageUrl ? [{ imageUrl: form.imageUrl, altText: form.name, isPrimary: true }] : [],
      };
      if (editingId) {
        await adminApi.put(`/products/${editingId}`, payload);
        showToast('Product updated in MySQL.');
      } else {
        await adminApi.post('/products', payload);
        showToast('New product created in MySQL.');
      }
      setShowProductModal(false);
      loadData();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleDeleteProduct = async (id: number) => {
    if (!confirm('Delete or archive this product?')) return;
    try {
      const res = await adminApi.delete(`/products/${id}`);
      showToast(res.data.data.message);
      loadData();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await adminApi.post('/categories', catForm);
      showToast('Category added.');
      setShowCatModal(false);
      setCatForm({ name: '', description: '', imageUrl: '' });
      loadData();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-neutral-500">Catalog Management</p>
          <h1 className="text-3xl font-semibold mt-1">Products &amp; Categories</h1>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" size="sm" onClick={() => setShowCatModal(true)}>
            <FolderPlus className="w-4 h-4" /> Add Category
          </Button>
          <Button size="sm" onClick={openNewProduct}>
            <Plus className="w-4 h-4" /> Add Product
          </Button>
        </div>
      </div>

      {/* Search */}
      <div className="bg-white border border-neutral-200 p-4">
        <Input
          placeholder="Search products by name, code, or brand..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
      </div>

      {/* Table */}
      <div className="bg-white border border-neutral-200 overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-neutral-200 bg-[#FAFAFA] text-left text-[10px] uppercase tracking-wider text-neutral-500">
              <th className="p-3.5">Product</th>
              <th className="p-3.5">Code</th>
              <th className="p-3.5">Category</th>
              <th className="p-3.5">Price</th>
              <th className="p-3.5">Stock</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {loading ? (
              <tr><td colSpan={7} className="p-6 text-center text-neutral-500">Loading products...</td></tr>
            ) : (
              products.map((p) => (
                <tr key={p.id} className="hover:bg-neutral-50">
                  <td className="p-3.5 flex items-center gap-3">
                    <img src={p.primaryImage} alt={p.name} className="w-10 h-12 object-cover bg-neutral-100" />
                    <div>
                      <p className="font-medium text-sm">{p.name}</p>
                      <p className="text-neutral-500">{p.brand}</p>
                    </div>
                  </td>
                  <td className="p-3.5 font-mono">{p.productCode}</td>
                  <td className="p-3.5">{p.categoryName}</td>
                  <td className="p-3.5">
                    <span className="font-semibold">{formatCurrency(p.sellingPrice)}</span>{' '}
                    <span className="text-neutral-400 line-through">{formatCurrency(p.originalPrice)}</span>
                  </td>
                  <td className="p-3.5">{p.totalStock} units</td>
                  <td className="p-3.5">
                    <Badge variant={p.isActive ? 'success' : 'danger'}>
                      {p.isActive ? 'Active' : 'Archived'}
                    </Badge>
                  </td>
                  <td className="p-3.5 text-right space-x-2">
                    <button onClick={() => openEditProduct(p.id)} className="p-1.5 border border-neutral-200 hover:border-black" title="Edit">
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => handleDeleteProduct(p.id)} className="p-1.5 border border-neutral-200 hover:border-red-600 text-red-600" title="Delete">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))
            )}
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

      {/* Product Add/Edit Modal */}
      {showProductModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-3xl max-h-[90vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-neutral-200 pb-3">
              <h2 className="text-xl font-semibold">{editingId ? 'Edit Product' : 'Add New Product'}</h2>
              <button onClick={() => setShowProductModal(false)}><X className="w-5 h-5" /></button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="uppercase tracking-wider font-semibold block mb-1">Category</label>
                  <select
                    value={form.categoryId}
                    onChange={(e) => setForm({ ...form, categoryId: Number(e.target.value) })}
                    className="w-full h-11 px-3 border border-neutral-300 bg-white"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="uppercase tracking-wider font-semibold block mb-1">Product Code</label>
                  <Input required value={form.productCode} onChange={(e) => setForm({ ...form, productCode: e.target.value })} />
                </div>
                <div>
                  <label className="uppercase tracking-wider font-semibold block mb-1">Brand</label>
                  <Input required value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} />
                </div>
              </div>

              <div>
                <label className="uppercase tracking-wider font-semibold block mb-1">Product Name</label>
                <Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="uppercase tracking-wider font-semibold block mb-1">Original Price (₹)</label>
                  <Input type="number" required value={form.originalPrice} onChange={(e) => setForm({ ...form, originalPrice: Number(e.target.value) })} />
                </div>
                <div>
                  <label className="uppercase tracking-wider font-semibold block mb-1">Selling Price (₹)</label>
                  <Input type="number" required value={form.sellingPrice} onChange={(e) => setForm({ ...form, sellingPrice: Number(e.target.value) })} />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="uppercase tracking-wider font-semibold block mb-1">Material Info</label>
                  <Input value={form.materialInfo} onChange={(e) => setForm({ ...form, materialInfo: e.target.value })} />
                </div>
                <div>
                  <label className="uppercase tracking-wider font-semibold block mb-1">Fit Type</label>
                  <Input value={form.fitType} onChange={(e) => setForm({ ...form, fitType: e.target.value })} />
                </div>
              </div>

              <div>
                <label className="uppercase tracking-wider font-semibold block mb-1">Description</label>
                <textarea
                  required
                  minLength={10}
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full p-3 border border-neutral-300 text-sm focus:border-black focus:outline-none"
                />
              </div>

              {/* Image URL + File Upload */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                <div className="sm:col-span-2">
                  <label className="uppercase tracking-wider font-semibold block mb-1">Primary Image URL</label>
                  <Input value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} />
                </div>
                <label className="h-11 px-4 border border-neutral-300 flex items-center justify-center gap-2 cursor-pointer hover:border-black">
                  <Upload className="w-4 h-4" />
                  <span>{uploading ? 'Uploading...' : 'Upload Image'}</span>
                  <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                </label>
              </div>

              {/* Flags */}
              <div className="flex flex-wrap gap-4 py-2">
                {[
                  ['isNewArrival', 'New Arrival'],
                  ['isTrending', 'Trending'],
                  ['isBestSeller', 'Best Seller'],
                  ['isBudgetFriendly', 'Budget Friendly'],
                  ['isPremium', 'Premium'],
                  ['isSeasonalOffer', 'Seasonal Offer'],
                  ['isFeatured', 'Featured'],
                ].map(([key, label]) => (
                  <label key={key} className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(form[key as keyof typeof form])}
                      onChange={(e) => setForm({ ...form, [key]: e.target.checked })}
                      className="accent-black"
                    />
                    {label}
                  </label>
                ))}
              </div>

              {/* Variants */}
              <div className="space-y-2 border-t border-neutral-200 pt-3">
                <div className="flex items-center justify-between">
                  <span className="uppercase tracking-wider font-semibold">Size / Colour Variants &amp; Stock</span>
                  <button
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        variants: [
                          ...form.variants,
                          {
                            sku: `${form.productCode}-XL-BLK-${form.variants.length + 1}`,
                            size: 'XL',
                            colorName: 'Charcoal Black',
                            colorHex: '#1C1C1C',
                            additionalPrice: 0,
                            stockQuantity: 15,
                            lowStockThreshold: 8,
                          },
                        ],
                      })
                    }
                    className="underline font-semibold"
                  >
                    + Add Variant
                  </button>
                </div>

                {form.variants.map((v, idx) => (
                  <div key={idx} className="grid grid-cols-5 gap-2 items-center">
                    <Input
                      required
                      placeholder="SKU"
                      value={v.sku}
                      onChange={(e) => {
                        const next = [...form.variants];
                        next[idx].sku = e.target.value;
                        setForm({ ...form, variants: next });
                      }}
                    />
                    <Input
                      required
                      placeholder="Size"
                      value={v.size}
                      onChange={(e) => {
                        const next = [...form.variants];
                        next[idx].size = e.target.value;
                        setForm({ ...form, variants: next });
                      }}
                    />
                    <Input
                      required
                      placeholder="Colour"
                      value={v.colorName}
                      onChange={(e) => {
                        const next = [...form.variants];
                        next[idx].colorName = e.target.value;
                        setForm({ ...form, variants: next });
                      }}
                    />
                    <Input
                      type="number"
                      required
                      placeholder="Stock"
                      value={v.stockQuantity}
                      onChange={(e) => {
                        const next = [...form.variants];
                        next[idx].stockQuantity = Number(e.target.value);
                        setForm({ ...form, variants: next });
                      }}
                    />
                    <button
                      type="button"
                      disabled={form.variants.length <= 1}
                      onClick={() =>
                        setForm({ ...form, variants: form.variants.filter((_, i) => i !== idx) })
                      }
                      className="text-red-600 underline disabled:opacity-30"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <Button type="button" variant="outline" onClick={() => setShowProductModal(false)}>Cancel</Button>
                <Button type="submit">{editingId ? 'Save Changes' : 'Create Product'}</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Category Modal */}
      {showCatModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Add Category</h2>
              <button onClick={() => setShowCatModal(false)}><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSaveCategory} className="space-y-3">
              <Input required placeholder="Category Name" value={catForm.name} onChange={(e) => setCatForm({ ...catForm, name: e.target.value })} />
              <Input placeholder="Description" value={catForm.description} onChange={(e) => setCatForm({ ...catForm, description: e.target.value })} />
              <Input placeholder="Image URL" value={catForm.imageUrl} onChange={(e) => setCatForm({ ...catForm, imageUrl: e.target.value })} />
              <Button type="submit" className="w-full">Save Category</Button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
