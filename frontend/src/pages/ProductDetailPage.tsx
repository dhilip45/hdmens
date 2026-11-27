import { Check, Heart, ShieldCheck, ShoppingBag, Star, Truck, ZoomIn } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ProductCard } from '../components/ProductCard';
import { Button } from '../components/ui/Button';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency, formatDate } from '../lib/utils';
import { api, getErrorMessage } from '../services/api';
import { Product } from '../types';

export function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, wishlistIds, toggleWishlist } = useAuth();
  const { addToCart, setBuyNowItem } = useCart();
  const { showToast } = useToast();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);
  const [zoomPos, setZoomPos] = useState<{ x: number; y: number } | null>(null);
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [quantity, setQuantity] = useState(1);

  // Review state
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    async function load() {
      if (!id) return;
      setLoading(true);
      try {
        const res = await api.get(`/products/${id}`);
        const p: Product = res.data.data;
        setProduct(p);
        setActiveImage(0);
        const defaultVariant = p.variants.find((v) => v.stockQuantity > 0) || p.variants[0];
        if (defaultVariant) {
          setSelectedColor(defaultVariant.colorName);
          setSelectedSize(defaultVariant.size);
        }
      } catch {
        setProduct(null);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id]);

  const colors = useMemo(() => {
    if (!product) return [];
    const map = new Map<string, string>();
    product.variants.forEach((v) => map.set(v.colorName, v.colorHex));
    return Array.from(map.entries()).map(([name, hex]) => ({ name, hex }));
  }, [product]);

  const sizesForColor = useMemo(() => {
    if (!product) return [];
    return product.variants.filter((v) => v.colorName === selectedColor);
  }, [product, selectedColor]);

  const activeVariant = useMemo(() => {
    if (!product) return undefined;
    return (
      product.variants.find((v) => v.colorName === selectedColor && v.size === selectedSize) ||
      sizesForColor[0] ||
      product.variants[0]
    );
  }, [product, selectedColor, selectedSize, sizesForColor]);

  if (loading) {
    return <div className="max-w-7xl mx-auto px-4 py-20 text-center text-sm">Loading product...</div>;
  }

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-semibold mb-3">Product Not Found</h1>
        <Link to="/shop">
          <Button>Return to Shop</Button>
        </Link>
      </div>
    );
  }

  const images =
    product.images && product.images.length > 0
      ? product.images
      : [{ imageUrl: 'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=900&q=80', isPrimary: true }];

  const currentImage = images[activeImage]?.imageUrl || images[0].imageUrl;
  const effectivePrice = product.sellingPrice + (activeVariant?.additionalPrice || 0);
  const stockQty = activeVariant?.stockQuantity ?? 0;

  const handleAddToCart = async () => {
    if (!activeVariant || stockQty < quantity) {
      showToast('Selected variant is out of stock.', 'error');
      return;
    }
    try {
      await addToCart({
        productId: product.id,
        variantId: activeVariant.id,
        quantity,
        guestItem: {
          productId: product.id,
          variantId: activeVariant.id,
          productName: product.name,
          productSlug: product.slug,
          productCode: product.productCode,
          sku: activeVariant.sku,
          size: activeVariant.size,
          colorName: activeVariant.colorName,
          colorHex: activeVariant.colorHex,
          unitPrice: effectivePrice,
          originalPrice: product.originalPrice,
          quantity,
          stockQuantity: stockQty,
          imageUrl: currentImage,
        },
      });
      showToast('Added to shopping bag');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleBuyNow = () => {
    if (!activeVariant || stockQty < quantity) {
      showToast('Selected variant is out of stock.', 'error');
      return;
    }
    setBuyNowItem({
      productId: product.id,
      variantId: activeVariant.id,
      quantity,
      productName: product.name,
      productCode: product.productCode,
      size: activeVariant.size,
      colorName: activeVariant.colorName,
      unitPrice: effectivePrice,
      imageUrl: currentImage,
    });
    if (!user) {
      showToast('Please log in to complete your purchase.', 'info');
      navigate('/login?redirect=/checkout?mode=buynow');
      return;
    }
    navigate('/checkout?mode=buynow');
  };

  const handleWishlist = async () => {
    if (!user) {
      showToast('Sign in to save items to your wishlist.', 'info');
      navigate('/login');
      return;
    }
    try {
      const added = await toggleWishlist(product.id);
      showToast(added ? 'Added to wishlist' : 'Removed from wishlist');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    setSubmittingReview(true);
    try {
      const res = await api.post(`/products/${product.id}/reviews`, {
        rating: reviewRating,
        title: reviewTitle,
        comment: reviewComment,
      });
      setProduct(res.data.data);
      setReviewTitle('');
      setReviewComment('');
      showToast('Thank you! Your review has been published.');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Breadcrumb */}
      <div className="text-xs text-neutral-500 mb-6 flex items-center gap-2">
        <Link to="/" className="hover:text-black">Home</Link>
        <span>/</span>
        <Link to={`/shop?category=${product.categorySlug}`} className="hover:text-black">
          {product.categoryName}
        </Link>
        <span>/</span>
        <span className="text-[#0A0A0A]">{product.name}</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Image Gallery with Interactive Zoom */}
        <div className="lg:col-span-7 space-y-4">
          <div
            className="relative aspect-[4/5] bg-neutral-100 overflow-hidden border border-neutral-200 cursor-zoom-in"
            onMouseMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const x = ((e.clientX - rect.left) / rect.width) * 100;
              const y = ((e.clientY - rect.top) / rect.height) * 100;
              setZoomPos({ x, y });
            }}
            onMouseLeave={() => setZoomPos(null)}
          >
            <img
              src={currentImage}
              alt={product.name}
              className="w-full h-full object-cover transition-transform duration-200"
              style={
                zoomPos
                  ? {
                      transform: 'scale(1.65)',
                      transformOrigin: `${zoomPos.x}% ${zoomPos.y}%`,
                    }
                  : undefined
              }
            />
            <div className="absolute bottom-3 right-3 bg-white/90 px-2.5 py-1 text-[10px] uppercase tracking-wider flex items-center gap-1.5 border border-neutral-200">
              <ZoomIn className="w-3.5 h-3.5" /> Hover to zoom
            </div>
          </div>

          <div className="grid grid-cols-4 gap-3">
            {images.map((img, idx) => (
              <button
                key={idx}
                onClick={() => setActiveImage(idx)}
                className={`aspect-[4/5] overflow-hidden border-2 transition-colors ${
                  activeImage === idx ? 'border-[#0A0A0A]' : 'border-transparent opacity-70 hover:opacity-100'
                }`}
              >
                <img src={img.imageUrl} alt={img.altText || product.name} className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </div>

        {/* Product Info */}
        <div className="lg:col-span-5 space-y-6">
          <div className="border-b border-neutral-200 pb-5">
            <div className="flex items-center justify-between text-xs uppercase tracking-[0.16em] text-neutral-500 mb-2">
              <span>{product.brand} · {product.productCode}</span>
              <span className="flex items-center gap-1 text-[#0A0A0A] font-semibold">
                <Star className="w-3.5 h-3.5 fill-[#0A0A0A]" />
                {product.ratingAvg.toFixed(1)} ({product.ratingCount} reviews)
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#0A0A0A]">
              {product.name}
            </h1>

            <div className="flex items-baseline gap-3 mt-4">
              <span className="text-2xl font-semibold">{formatCurrency(effectivePrice)}</span>
              {product.originalPrice > effectivePrice && (
                <>
                  <span className="text-base text-neutral-400 line-through">
                    {formatCurrency(product.originalPrice)}
                  </span>
                  <span className="text-xs font-semibold uppercase tracking-wider bg-[#0A0A0A] text-white px-2 py-0.5">
                    Save {Math.round(product.discountPercentage)}%
                  </span>
                </>
              )}
            </div>
            <p className="text-[11px] text-neutral-500 mt-1">Inclusive of all taxes</p>
          </div>

          {/* Colour Selection */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] mb-2.5">
              Colour: <span className="font-normal text-neutral-600">{selectedColor}</span>
            </p>
            <div className="flex flex-wrap gap-2.5">
              {colors.map((c) => (
                <button
                  key={c.name}
                  onClick={() => {
                    setSelectedColor(c.name);
                    const matching = product.variants.find((v) => v.colorName === c.name && v.size === selectedSize);
                    if (!matching) {
                      const fallback = product.variants.find((v) => v.colorName === c.name);
                      if (fallback) setSelectedSize(fallback.size);
                    }
                  }}
                  className={`flex items-center gap-2 px-3 py-1.5 border text-xs ${
                    selectedColor === c.name
                      ? 'border-[#0A0A0A] bg-neutral-50 font-semibold'
                      : 'border-neutral-300 hover:border-black'
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-neutral-300"
                    style={{ backgroundColor: c.hex }}
                  />
                  {c.name}
                </button>
              ))}
            </div>
          </div>

          {/* Size Selection */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <p className="text-xs font-semibold uppercase tracking-[0.14em]">
                Size: <span className="font-normal text-neutral-600">{selectedSize}</span>
              </p>
              <span className="text-[11px] text-neutral-500">SKU: {activeVariant?.sku}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {sizesForColor.map((v) => (
                <button
                  key={v.id}
                  disabled={v.stockQuantity === 0}
                  onClick={() => setSelectedSize(v.size)}
                  className={`min-w-[52px] h-10 px-3 border text-xs font-medium transition-colors ${
                    selectedSize === v.size
                      ? 'bg-[#0A0A0A] text-white border-[#0A0A0A]'
                      : v.stockQuantity === 0
                      ? 'border-neutral-200 text-neutral-300 line-through cursor-not-allowed'
                      : 'border-neutral-300 hover:border-[#0A0A0A]'
                  }`}
                >
                  {v.size}
                </button>
              ))}
            </div>
            <p className="text-xs mt-2">
              {stockQty === 0 ? (
                <span className="text-red-600 font-medium">Out of Stock in this variant</span>
              ) : stockQty <= 8 ? (
                <span className="text-amber-700 font-medium">Hurry! Only {stockQty} left in stock</span>
              ) : (
                <span className="text-emerald-700 font-medium">In Stock ({stockQty} units ready to ship)</span>
              )}
            </p>
          </div>

          {/* Quantity & Action Buttons */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-3">
              <div className="flex items-center border border-neutral-300 h-12">
                <button
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="px-4 h-full hover:bg-neutral-100 text-sm"
                >
                  -
                </button>
                <span className="px-4 text-sm font-medium">{quantity}</span>
                <button
                  onClick={() => setQuantity((q) => Math.min(Math.max(1, stockQty), q + 1))}
                  className="px-4 h-full hover:bg-neutral-100 text-sm"
                >
                  +
                </button>
              </div>
              <Button
                onClick={handleAddToCart}
                disabled={stockQty === 0}
                className="flex-1 h-12"
              >
                <ShoppingBag className="w-4 h-4" /> Add to Bag
              </Button>
              <button
                onClick={handleWishlist}
                aria-label="Save to wishlist"
                className="h-12 w-12 border border-neutral-300 flex items-center justify-center hover:border-black"
              >
                <Heart className={`w-5 h-5 ${wishlistIds.has(product.id) ? 'fill-black' : ''}`} />
              </button>
            </div>

            <Button
              variant="outline"
              onClick={handleBuyNow}
              disabled={stockQty === 0}
              className="w-full h-12"
            >
              Buy Now — Express Checkout
            </Button>
          </div>

          {/* Details & Material Specs */}
          <div className="border-t border-neutral-200 pt-6 space-y-4 text-sm text-neutral-700">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0A0A0A] mb-1.5">
                Description
              </h3>
              <p className="leading-relaxed text-xs sm:text-sm">{product.description}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#FAFAFA] p-4 border border-neutral-200 text-xs">
              <div>
                <span className="font-semibold text-[#0A0A0A] block uppercase tracking-wider text-[10px]">
                  Material
                </span>
                <span className="text-neutral-600">{product.materialInfo || 'Premium Cotton Blend'}</span>
              </div>
              <div>
                <span className="font-semibold text-[#0A0A0A] block uppercase tracking-wider text-[10px]">
                  Fit Silhouette
                </span>
                <span className="text-neutral-600">{product.fitType || 'Tailored Fit'}</span>
              </div>
              <div className="sm:col-span-2">
                <span className="font-semibold text-[#0A0A0A] block uppercase tracking-wider text-[10px]">
                  Wash &amp; Care
                </span>
                <span className="text-neutral-600">{product.careInstructions}</span>
              </div>
            </div>

            <div className="flex flex-col gap-2 text-xs text-neutral-600 pt-2">
              <div className="flex items-center gap-2"><Truck className="w-4 h-4 text-black" /> Free shipping on orders over ₹999</div>
              <div className="flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-black" /> Cash on Delivery &amp; 14-day hassle-free exchange</div>
            </div>
          </div>
        </div>
      </div>

      {/* Customer Reviews Section */}
      <section className="mt-16 pt-12 border-t border-neutral-200 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5">
          <h2 className="text-2xl font-semibold mb-2">Customer Reviews</h2>
          <p className="text-sm text-neutral-600 mb-6">
            Rated {product.ratingAvg.toFixed(1)} out of 5 across {product.ratingCount} verified ratings.
          </p>

          <form onSubmit={handleReviewSubmit} className="border border-neutral-200 p-5 bg-[#FAFAFA] space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-[0.16em]">Write a Review</h3>
            <div>
              <label className="text-xs text-neutral-600 block mb-1">Rating</label>
              <div className="flex gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    type="button"
                    key={star}
                    onClick={() => setReviewRating(star)}
                    className="p-1"
                  >
                    <Star className={`w-5 h-5 ${star <= reviewRating ? 'fill-[#0A0A0A] text-[#0A0A0A]' : 'text-neutral-300'}`} />
                  </button>
                ))}
              </div>
            </div>
            <input
              type="text"
              required
              minLength={3}
              value={reviewTitle}
              onChange={(e) => setReviewTitle(e.target.value)}
              placeholder="Review headline (e.g., Great tailored fit)"
              className="w-full h-10 px-3 border border-neutral-300 bg-white text-sm focus:border-black focus:outline-none"
            />
            <textarea
              required
              minLength={10}
              rows={3}
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="Share details on fabric quality, fit, and comfort..."
              className="w-full p-3 border border-neutral-300 bg-white text-sm focus:border-black focus:outline-none"
            />
            <Button type="submit" disabled={submittingReview} size="sm">
              {submittingReview ? 'Submitting...' : user ? 'Submit Review' : 'Login to Review'}
            </Button>
          </form>
        </div>

        <div className="lg:col-span-7 space-y-4">
          {(product.reviews || []).length === 0 ? (
            <p className="text-sm text-neutral-500">Be the first customer to review this style.</p>
          ) : (
            (product.reviews || []).map((rev) => (
              <div key={rev.id} className="border border-neutral-200 p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1">
                    {[...Array(5)].map((_, idx) => (
                      <Star
                        key={idx}
                        className={`w-3.5 h-3.5 ${idx < rev.rating ? 'fill-[#0A0A0A] text-[#0A0A0A]' : 'text-neutral-300'}`}
                      />
                    ))}
                  </div>
                  <span className="text-[11px] text-neutral-500">{formatDate(rev.createdAt)}</span>
                </div>
                <h4 className="text-sm font-semibold">{rev.title}</h4>
                <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">{rev.comment}</p>
                <div className="flex items-center gap-2 text-[11px] text-neutral-500 pt-1">
                  <span className="font-medium text-[#0A0A0A]">{rev.customerName}</span>
                  {rev.isVerifiedPurchase && (
                    <span className="inline-flex items-center gap-1 text-emerald-700">
                      <Check className="w-3 h-3" /> Verified Buyer
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Similar Products */}
      {(product.similarProducts || []).length > 0 && (
        <section className="mt-16 pt-12 border-t border-neutral-200">
          <h2 className="text-3xl font-semibold mb-6">Similar Styles</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {product.similarProducts!.map((sp) => (
              <ProductCard key={sp.id} product={sp} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
