import { SlidersHorizontal, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ProductCard } from '../components/ProductCard';
import { Button } from '../components/ui/Button';
import { api } from '../services/api';
import { Category, Product } from '../types';

export function ProductListingPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [facets, setFacets] = useState<{
    brands: string[];
    sizes: string[];
    colors: Array<{ name: string; hex: string }>;
  }>({ brands: [], sizes: [], colors: [] });
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const selectedCategory = searchParams.get('category') || '';
  const selectedCollection = searchParams.get('collection') || '';
  const selectedSize = searchParams.get('size') || '';
  const selectedColor = searchParams.get('color') || '';
  const selectedBrand = searchParams.get('brand') || '';
  const selectedMinPrice = searchParams.get('minPrice') || '';
  const selectedMaxPrice = searchParams.get('maxPrice') || '';
  const selectedInStock = searchParams.get('inStock') || '';
  const selectedMinRating = searchParams.get('minRating') || '';
  const selectedSearch = searchParams.get('search') || '';
  const selectedSort = searchParams.get('sort') || 'featured';
  const currentPage = Number(searchParams.get('page') || 1);

  useEffect(() => {
    api.get('/categories').then((res) => setCategories(res.data.data || []));
  }, []);

  useEffect(() => {
    async function loadProducts() {
      setLoading(true);
      try {
        const res = await api.get('/products', {
          params: {
            category: selectedCategory || undefined,
            collection: selectedCollection || undefined,
            size: selectedSize || undefined,
            color: selectedColor || undefined,
            brand: selectedBrand || undefined,
            minPrice: selectedMinPrice || undefined,
            maxPrice: selectedMaxPrice || undefined,
            inStock: selectedInStock || undefined,
            minRating: selectedMinRating || undefined,
            search: selectedSearch || undefined,
            sort: selectedSort,
            page: currentPage,
            limit: 12,
          },
        });
        setProducts(res.data.data.items || []);
        setPagination(res.data.data.pagination || { page: 1, totalPages: 1, total: 0 });
        if (res.data.data.facets) {
          setFacets(res.data.data.facets);
        }
      } finally {
        setLoading(false);
      }
    }
    loadProducts();
  }, [
    selectedCategory,
    selectedCollection,
    selectedSize,
    selectedColor,
    selectedBrand,
    selectedMinPrice,
    selectedMaxPrice,
    selectedInStock,
    selectedMinRating,
    selectedSearch,
    selectedSort,
    currentPage,
  ]);

  const updateFilter = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    if (key !== 'page') next.delete('page');
    setSearchParams(next);
  };

  const clearAllFilters = () => {
    setSearchParams({});
  };

  const FilterPanel = (
    <div className="space-y-7 text-sm">
      <div className="flex items-center justify-between border-b border-neutral-200 pb-3">
        <span className="text-xs font-semibold uppercase tracking-[0.18em]">Filters</span>
        <button onClick={clearAllFilters} className="text-xs text-neutral-500 hover:text-black underline">
          Clear All
        </button>
      </div>

      {/* Category Filter */}
      <div>
        <h4 className="text-xs font-semibold uppercase tracking-[0.14em] mb-3">Category</h4>
        <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
          <button
            onClick={() => updateFilter('category', '')}
            className={`block w-full text-left text-xs py-1 ${
              !selectedCategory ? 'font-semibold text-black' : 'text-neutral-600 hover:text-black'
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => updateFilter('category', selectedCategory === cat.slug ? '' : cat.slug)}
              className={`flex items-center justify-between w-full text-left text-xs py-1 ${
                selectedCategory === cat.slug
                  ? 'font-semibold text-black'
                  : 'text-neutral-600 hover:text-black'
              }`}
            >
              <span>{cat.name}</span>
              <span className="text-[11px] text-neutral-400">{cat.productCount}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Price Range Filter */}
      <div>
        <h4 className="text-xs font-semibold uppercase tracking-[0.14em] mb-3">Price Range (₹)</h4>
        <div className="grid grid-cols-2 gap-2 mb-2.5">
          <input
            type="number"
            placeholder="Min"
            value={selectedMinPrice}
            onChange={(e) => updateFilter('minPrice', e.target.value)}
            className="h-9 px-2.5 border border-neutral-300 text-xs focus:border-black focus:outline-none"
          />
          <input
            type="number"
            placeholder="Max"
            value={selectedMaxPrice}
            onChange={(e) => updateFilter('maxPrice', e.target.value)}
            className="h-9 px-2.5 border border-neutral-300 text-xs focus:border-black focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            { label: 'Under ₹999', min: '', max: '999' },
            { label: '₹1k - ₹2k', min: '1000', max: '2000' },
            { label: '₹2k+', min: '2000', max: '' },
          ].map((preset) => (
            <button
              key={preset.label}
              onClick={() => {
                const next = new URLSearchParams(searchParams);
                if (preset.min) next.set('minPrice', preset.min);
                else next.delete('minPrice');
                if (preset.max) next.set('maxPrice', preset.max);
                else next.delete('maxPrice');
                next.delete('page');
                setSearchParams(next);
              }}
              className="px-2.5 py-1 border border-neutral-300 text-[11px] hover:border-black"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Size Filter */}
      <div>
        <h4 className="text-xs font-semibold uppercase tracking-[0.14em] mb-3">Size</h4>
        <div className="flex flex-wrap gap-1.5">
          {facets.sizes.map((size) => (
            <button
              key={size}
              onClick={() => updateFilter('size', selectedSize === size ? '' : size)}
              className={`px-3 py-1.5 text-xs border transition-colors ${
                selectedSize === size
                  ? 'bg-[#0A0A0A] text-white border-[#0A0A0A]'
                  : 'bg-white text-neutral-700 border-neutral-300 hover:border-black'
              }`}
            >
              {size}
            </button>
          ))}
        </div>
      </div>

      {/* Colour Filter */}
      <div>
        <h4 className="text-xs font-semibold uppercase tracking-[0.14em] mb-3">Colour</h4>
        <div className="space-y-1.5 max-h-44 overflow-y-auto">
          {facets.colors.map((c) => (
            <button
              key={c.name}
              onClick={() => updateFilter('color', selectedColor === c.name ? '' : c.name)}
              className={`flex items-center gap-2.5 w-full text-left text-xs py-1 ${
                selectedColor === c.name ? 'font-semibold text-black' : 'text-neutral-600'
              }`}
            >
              <span
                className="w-3.5 h-3.5 rounded-full border border-neutral-300 shrink-0"
                style={{ backgroundColor: c.hex }}
              />
              <span>{c.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Brand Filter */}
      <div>
        <h4 className="text-xs font-semibold uppercase tracking-[0.14em] mb-3">Brand / Line</h4>
        <div className="space-y-1.5">
          {facets.brands.map((brand) => (
            <button
              key={brand}
              onClick={() => updateFilter('brand', selectedBrand === brand ? '' : brand)}
              className={`block w-full text-left text-xs py-1 ${
                selectedBrand === brand ? 'font-semibold text-black' : 'text-neutral-600'
              }`}
            >
              {brand}
            </button>
          ))}
        </div>
      </div>

      {/* Availability & Rating */}
      <div className="space-y-4">
        <div>
          <h4 className="text-xs font-semibold uppercase tracking-[0.14em] mb-2">Availability</h4>
          <label className="flex items-center gap-2 text-xs text-neutral-700 cursor-pointer">
            <input
              type="checkbox"
              checked={selectedInStock === 'true'}
              onChange={(e) => updateFilter('inStock', e.target.checked ? 'true' : '')}
              className="accent-black"
            />
            In Stock Only
          </label>
        </div>

        <div>
          <h4 className="text-xs font-semibold uppercase tracking-[0.14em] mb-2">Customer Rating</h4>
          <div className="space-y-1.5">
            {[
              { label: '4.5 Stars & Up', val: '4.5' },
              { label: '4.0 Stars & Up', val: '4.0' },
              { label: 'All Ratings', val: '' },
            ].map((r) => (
              <button
                key={r.label}
                onClick={() => updateFilter('minRating', r.val)}
                className={`block text-xs ${
                  selectedMinRating === r.val ? 'font-semibold text-black' : 'text-neutral-600'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-neutral-200 pb-6 mb-8">
        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-neutral-500">
            HD Men&apos;s Collections Catalog
          </p>
          <h1 className="text-3xl sm:text-4xl font-semibold mt-1">
            {selectedSearch
              ? `Search: "${selectedSearch}"`
              : selectedCollection
              ? selectedCollection.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase())
              : selectedCategory
              ? categories.find((c) => c.slug === selectedCategory)?.name || 'Collection'
              : 'All Menswear'}
          </h1>
          <p className="text-xs text-neutral-500 mt-1">{pagination.total} styles found</p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setMobileFiltersOpen(true)}
            className="lg:hidden inline-flex items-center gap-2 h-10 px-4 border border-neutral-300 text-xs font-semibold uppercase tracking-wider"
          >
            <SlidersHorizontal className="w-4 h-4" /> Filters
          </button>

          <select
            value={selectedSort}
            onChange={(e) => updateFilter('sort', e.target.value)}
            className="h-10 px-3 border border-neutral-300 bg-white text-xs font-medium focus:border-black focus:outline-none"
          >
            <option value="featured">Sort: Featured</option>
            <option value="newest">Sort: Newest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating">Customer Rating</option>
            <option value="discount">Biggest Discount</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block lg:col-span-3">{FilterPanel}</aside>

        {/* Mobile Filters Modal */}
        {mobileFiltersOpen && (
          <div className="fixed inset-0 z-50 bg-black/50 lg:hidden flex">
            <div className="bg-white w-80 max-w-full h-full p-6 overflow-y-auto">
              <div className="flex justify-end mb-4">
                <button onClick={() => setMobileFiltersOpen(false)}>
                  <X className="w-5 h-5" />
                </button>
              </div>
              {FilterPanel}
            </div>
          </div>
        )}

        {/* Product Grid */}
        <div className="lg:col-span-9">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {[...Array(6)].map((_, idx) => (
                <div key={idx} className="aspect-[3/4] bg-neutral-100 animate-pulse" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="py-20 text-center border border-neutral-200 bg-[#FAFAFA] px-4">
              <p className="text-lg font-medium mb-2">No matching styles found</p>
              <p className="text-xs text-neutral-500 mb-6">
                Try clearing some filters or searching for another term.
              </p>
              <Button onClick={clearAllFilters} variant="outline">
                Reset All Filters
              </Button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              {/* Pagination */}
              {pagination.totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 mt-12">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={pagination.page <= 1}
                    onClick={() => updateFilter('page', String(pagination.page - 1))}
                  >
                    Previous
                  </Button>
                  <span className="text-xs text-neutral-600 px-3">
                    Page {pagination.page} of {pagination.totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={pagination.page >= pagination.totalPages}
                    onClick={() => updateFilter('page', String(pagination.page + 1))}
                  >
                    Next
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
