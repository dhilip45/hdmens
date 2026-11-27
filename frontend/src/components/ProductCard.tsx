import { Heart, ShoppingBag, Star } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency } from '../lib/utils';
import { getErrorMessage } from '../services/api';
import { Product } from '../types';

export function ProductCard({ product }: { product: Product }) {
  const { user, wishlistIds, toggleWishlist } = useAuth();
  const { addToCart } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);

  const isWishlisted = wishlistIds.has(product.id);
  const primaryImage =
    product.primaryImage ||
    product.images?.[0]?.imageUrl ||
    'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=900&q=80';

  const firstAvailableVariant =
    product.variants?.find((v) => v.stockQuantity > 0) || product.variants?.[0];

  const handleWishlist = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      showToast('Please sign in to save items to your wishlist.', 'info');
      navigate('/login');
      return;
    }
    try {
      const added = await toggleWishlist(product.id);
      showToast(added ? 'Saved to wishlist' : 'Removed from wishlist');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleQuickAdd = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!firstAvailableVariant || firstAvailableVariant.stockQuantity <= 0) {
      showToast('This product is currently out of stock.', 'error');
      return;
    }
    setAdding(true);
    try {
      await addToCart({
        productId: product.id,
        variantId: firstAvailableVariant.id,
        quantity: 1,
        guestItem: {
          productId: product.id,
          variantId: firstAvailableVariant.id,
          productName: product.name,
          productSlug: product.slug,
          productCode: product.productCode,
          sku: firstAvailableVariant.sku,
          size: firstAvailableVariant.size,
          colorName: firstAvailableVariant.colorName,
          colorHex: firstAvailableVariant.colorHex,
          unitPrice: product.sellingPrice + (firstAvailableVariant.additionalPrice || 0),
          originalPrice: product.originalPrice,
          quantity: 1,
          stockQuantity: firstAvailableVariant.stockQuantity,
          imageUrl: primaryImage,
        },
      });
      showToast(`Added ${product.name} (${firstAvailableVariant.size}) to bag`);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="group flex flex-col bg-white border border-neutral-200/80 hover:border-neutral-400 transition-colors">
      <Link to={`/product/${product.slug}`} className="relative aspect-[3/4] overflow-hidden bg-neutral-100">
        <img
          src={primaryImage}
          alt={product.name}
          loading="lazy"
          className="h-full w-full object-cover object-center transition-transform duration-700 group-hover:scale-105"
        />

        {/* Top badges */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5">
          {product.discountPercentage > 0 && (
            <span className="bg-[#0A0A0A] text-white px-2 py-0.5 text-[10px] font-semibold tracking-wider uppercase">
              -{Math.round(product.discountPercentage)}%
            </span>
          )}
          {product.isNewArrival && (
            <span className="bg-white/95 text-[#0A0A0A] px-2 py-0.5 text-[10px] font-semibold tracking-wider uppercase border border-neutral-200">
              New
            </span>
          )}
        </div>

        {/* Wishlist Button */}
        <button
          onClick={handleWishlist}
          aria-label="Toggle wishlist"
          className="absolute top-3 right-3 w-8 h-8 flex items-center justify-center bg-white/90 hover:bg-white text-[#0A0A0A] transition-colors shadow-sm"
        >
          <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-[#0A0A0A] text-[#0A0A0A]' : ''}`} />
        </button>

        {/* Quick Add overlay on hover */}
        <div className="absolute inset-x-3 bottom-3 translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300">
          <button
            onClick={handleQuickAdd}
            disabled={adding || product.totalStock === 0}
            className="w-full h-10 bg-[#0A0A0A]/95 hover:bg-[#0A0A0A] text-white text-[11px] font-semibold uppercase tracking-[0.14em] flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            {product.totalStock === 0 ? 'Out of Stock' : adding ? 'Adding...' : 'Quick Add'}
          </button>
        </div>
      </Link>

      <div className="p-4 flex flex-col flex-1 justify-between gap-3">
        <div>
          <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.12em] text-neutral-500 mb-1">
            <span>{product.productCode}</span>
            <span className="flex items-center gap-1 text-[#0A0A0A] font-medium">
              <Star className="w-3 h-3 fill-[#0A0A0A]" />
              {product.ratingAvg.toFixed(1)} ({product.ratingCount})
            </span>
          </div>

          <Link
            to={`/product/${product.slug}`}
            className="text-sm font-medium text-[#0A0A0A] hover:underline line-clamp-1"
          >
            {product.name}
          </Link>

          <p className="text-xs text-neutral-500 mt-0.5">{product.categoryName}</p>
        </div>

        <div className="space-y-2.5">
          {/* Colours & Sizes */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {(product.colors || []).slice(0, 4).map((c) => (
                <span
                  key={c.name}
                  title={c.name}
                  className="w-3.5 h-3.5 rounded-full border border-neutral-300"
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>
            <span className="text-[11px] text-neutral-500 truncate">
              {(product.sizes || []).join(' · ')}
            </span>
          </div>

          {/* Pricing & Availability */}
          <div className="flex items-center justify-between pt-2 border-t border-neutral-100">
            <div className="flex items-baseline gap-2">
              <span className="text-sm font-semibold text-[#0A0A0A]">
                {formatCurrency(product.sellingPrice)}
              </span>
              {product.originalPrice > product.sellingPrice && (
                <span className="text-xs text-neutral-400 line-through">
                  {formatCurrency(product.originalPrice)}
                </span>
              )}
            </div>
            <span
              className={`text-[10px] font-semibold uppercase tracking-wider ${
                product.availabilityStatus === 'Out of Stock'
                  ? 'text-red-600'
                  : product.availabilityStatus === 'Low Stock'
                  ? 'text-amber-700'
                  : 'text-emerald-700'
              }`}
            >
              {product.availabilityStatus}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
