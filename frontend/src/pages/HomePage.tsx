import { ArrowRight, Check, Shield, Sparkles, Star, Truck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ProductCard } from '../components/ProductCard';
import { Button } from '../components/ui/Button';
import { useToast } from '../context/ToastContext';
import { api } from '../services/api';
import { Category, Product } from '../types';

function ProductSection({
  title,
  subtitle,
  products,
  viewAllTo,
  bgClass = 'bg-white',
}: {
  title: string;
  subtitle: string;
  products: Product[];
  viewAllTo: string;
  bgClass?: string;
}) {
  if (products.length === 0) return null;
  return (
    <section className={`py-14 sm:py-16 ${bgClass}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-[11px] uppercase tracking-[0.22em] text-neutral-500 mb-1.5">
              {subtitle}
            </p>
            <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#0A0A0A]">
              {title}
            </h2>
          </div>
          <Link
            to={viewAllTo}
            className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] border-b border-[#0A0A0A] pb-1 hover:opacity-70 w-fit"
          >
            View Collection <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {products.slice(0, 4).map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </div>
    </section>
  );
}

const TESTIMONIALS = [
  {
    name: 'Rohan Kulkarni',
    city: 'Pune',
    quote:
      'Finally a men’s brand that delivers clean international tailoring without inflated luxury markups. My linen shirts and chinos look sharp every single day.',
  },
  {
    name: 'Siddharth Nair',
    city: 'Bengaluru',
    quote:
      'Ordered two Supima tees and a charcoal blazer. The fabric weight and stitching easily rival brands costing three times as much.',
  },
  {
    name: 'Arjun Malhotra',
    city: 'New Delhi',
    quote:
      'Transparent pricing, super fast delivery, and consistent sizing across shirts and denim. HD Men’s Collections has become my go-to showroom online.',
  },
];

export function HomePage() {
  const { showToast } = useToast();
  const [categories, setCategories] = useState<Category[]>([]);
  const [sections, setSections] = useState<{
    newArrivals: Product[];
    trending: Product[];
    bestSellers: Product[];
    budgetFriendly: Product[];
    premium: Product[];
    seasonal: Product[];
    featured: Product[];
  }>({
    newArrivals: [],
    trending: [],
    bestSellers: [],
    budgetFriendly: [],
    premium: [],
    seasonal: [],
    featured: [],
  });
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState('');

  useEffect(() => {
    async function loadHome() {
      try {
        const [catRes, newRes, trendRes, bestRes, budgetRes, premRes, seasonRes, featRes] =
          await Promise.all([
            api.get('/categories'),
            api.get('/products?collection=new_arrival&limit=4'),
            api.get('/products?collection=trending&limit=4'),
            api.get('/products?collection=best_seller&limit=4'),
            api.get('/products?collection=budget_friendly&limit=4'),
            api.get('/products?collection=premium&limit=4'),
            api.get('/products?collection=seasonal_offer&limit=4'),
            api.get('/products?collection=featured&limit=4'),
          ]);

        setCategories(catRes.data.data || []);
        setSections({
          newArrivals: newRes.data.data.items || [],
          trending: trendRes.data.data.items || [],
          bestSellers: bestRes.data.data.items || [],
          budgetFriendly: budgetRes.data.data.items || [],
          premium: premRes.data.data.items || [],
          seasonal: seasonRes.data.data.items || [],
          featured: featRes.data.data.items || [],
        });
      } finally {
        setLoading(false);
      }
    }
    loadHome();
  }, []);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    showToast('Subscribed! Watch your inbox for our latest seasonal lookbooks.');
    setEmail('');
  };

  return (
    <div>
      {/* Editorial Hero Banner */}
      <section className="relative bg-[#0A0A0A] text-white overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[540px] lg:min-h-[640px]">
          <div className="lg:col-span-6 flex flex-col justify-center px-6 sm:px-12 lg:px-16 py-16 lg:py-24 z-10">
            <span className="text-[11px] uppercase tracking-[0.28em] text-neutral-400 mb-4">
              Autumn / Winter &apos;26 Menswear Edit
            </span>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-semibold leading-[1.06] tracking-tight mb-6">
              Elevated Menswear.
              <br />
              Honest Everyday Prices.
            </h1>
            <p className="text-sm sm:text-base text-neutral-300 max-w-lg leading-relaxed mb-8">
              Premium Style. Trusted Quality. Affordable Prices. Discover sharp shirts, structured
              tailoring, heavyweight tees, and modern essentials crafted for every generation.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link to="/shop">
                <Button className="bg-white text-[#0A0A0A] hover:bg-neutral-200 h-12 px-8">
                  Shop Collection
                </Button>
              </Link>
              <Link to="/shop?collection=budget_friendly">
                <Button
                  variant="outline"
                  className="border-neutral-600 bg-transparent text-white hover:bg-white hover:text-[#0A0A0A] h-12 px-8"
                >
                  Under ₹999
                </Button>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 relative min-h-[340px] lg:min-h-full">
            <img
              src="https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=1400&q=85"
              alt="HD Men's Collections Editorial Menswear"
              className="absolute inset-0 w-full h-full object-cover object-top"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0A0A0A] via-[#0A0A0A]/30 to-transparent lg:via-transparent" />
          </div>
        </div>
      </section>

      {/* Value Props Strip */}
      <section className="border-b border-neutral-200 bg-[#FAFAFA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 grid grid-cols-2 lg:grid-cols-4 gap-6 text-xs">
          <div className="flex items-center gap-3">
            <Sparkles className="w-5 h-5 text-[#0A0A0A] shrink-0" />
            <div>
              <p className="font-semibold uppercase tracking-wider">Direct Wholesale Quality</p>
              <p className="text-neutral-500">Curated fabrics without middlemen</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Truck className="w-5 h-5 text-[#0A0A0A] shrink-0" />
            <div>
              <p className="font-semibold uppercase tracking-wider">Free Express Shipping</p>
              <p className="text-neutral-500">On all orders above ₹999</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Shield className="w-5 h-5 text-[#0A0A0A] shrink-0" />
            <div>
              <p className="font-semibold uppercase tracking-wider">Cash On Delivery</p>
              <p className="text-neutral-500">Pay comfortably at your doorstep</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Check className="w-5 h-5 text-[#0A0A0A] shrink-0" />
            <div>
              <p className="font-semibold uppercase tracking-wider">14-Day Easy Exchange</p>
              <p className="text-neutral-500">Hassle-free size swaps</p>
            </div>
          </div>
        </div>
      </section>

      {/* 12 Categories Showcase */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-[11px] uppercase tracking-[0.22em] text-neutral-500 mb-1.5">
                Explore All Departments
              </p>
              <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight">
                Shop By Category
              </h2>
            </div>
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] border-b border-[#0A0A0A] pb-1 w-fit"
            >
              Browse Full Catalog <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/shop?category=${cat.slug}`}
                className="group relative aspect-[4/5] overflow-hidden bg-neutral-100 border border-neutral-200"
              >
                <img
                  src={
                    cat.imageUrl ||
                    'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=600&q=80'
                  }
                  alt={cat.name}
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                <div className="absolute inset-x-3 bottom-3 text-white">
                  <p className="text-xs font-semibold uppercase tracking-[0.12em]">{cat.name}</p>
                  <p className="text-[10px] text-neutral-300 mt-0.5">{cat.productCount} Styles</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {loading ? (
        <div className="max-w-7xl mx-auto px-4 py-16 text-center text-sm text-neutral-500">
          Loading curated collections...
        </div>
      ) : (
        <>
          <ProductSection
            title="New Arrivals"
            subtitle="Just Landed This Season"
            products={sections.newArrivals}
            viewAllTo="/shop?collection=new_arrival"
            bgClass="bg-[#FAFAFA]"
          />

          <ProductSection
            title="Trending Collections"
            subtitle="Most Wanted Silhouettes"
            products={sections.trending}
            viewAllTo="/shop?collection=trending"
            bgClass="bg-white"
          />

          {/* Seasonal Offers Dual Banner */}
          <section className="py-10 bg-[#0A0A0A] text-white">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
              <div className="space-y-4">
                <span className="text-[11px] uppercase tracking-[0.25em] text-neutral-400">
                  Seasonal Offer · Limited Time
                </span>
                <h2 className="text-3xl sm:text-4xl font-semibold">
                  Up to 40% Off Wardrobe Staples
                </h2>
                <p className="text-sm text-neutral-300 max-w-md">
                  Upgrade your workwear and weekend rotation with extra savings. Apply{' '}
                  <span className="font-semibold text-white">FESTIVE20</span> at checkout on orders above ₹1,999.
                </p>
                <Link to="/shop?collection=seasonal_offer" className="inline-block pt-2">
                  <Button className="bg-white text-[#0A0A0A] hover:bg-neutral-200">
                    Explore Seasonal Offers
                  </Button>
                </Link>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <img
                  src="https://images.unsplash.com/photo-1516826957135-700dedea698c?auto=format&fit=crop&w=700&q=80"
                  alt="Casual Street Edit"
                  className="aspect-[4/5] object-cover"
                />
                <img
                  src="https://images.unsplash.com/photo-1593030761757-71fae45fa0e7?auto=format&fit=crop&w=700&q=80"
                  alt="Tailored Blazers"
                  className="aspect-[4/5] object-cover mt-6"
                />
              </div>
            </div>
          </section>

          <ProductSection
            title="Best Sellers"
            subtitle="Customer Favourites"
            products={sections.bestSellers}
            viewAllTo="/shop?collection=best_seller"
            bgClass="bg-white"
          />

          <ProductSection
            title="Budget-Friendly Collections"
            subtitle="Everyday Style Under ₹999"
            products={sections.budgetFriendly}
            viewAllTo="/shop?collection=budget_friendly"
            bgClass="bg-[#FAFAFA]"
          />

          <ProductSection
            title="HD Atelier Premium"
            subtitle="Tailored Luxury & Fine Fabrics"
            products={sections.premium}
            viewAllTo="/shop?collection=premium"
            bgClass="bg-white"
          />

          <ProductSection
            title="Seasonal Offers"
            subtitle="Special Value Markdowns"
            products={sections.seasonal}
            viewAllTo="/shop?collection=seasonal_offer"
            bgClass="bg-[#FAFAFA]"
          />

          <ProductSection
            title="Featured Products"
            subtitle="Handpicked By Our Stylists"
            products={sections.featured}
            viewAllTo="/shop?collection=featured"
            bgClass="bg-white"
          />
        </>
      )}

      {/* Brand Philosophy + Testimonials */}
      <section className="py-16 bg-[#F5F5F4] border-y border-neutral-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-[11px] uppercase tracking-[0.24em] text-neutral-500 mb-2">
              Trusted Across India
            </p>
            <h2 className="text-3xl sm:text-4xl font-semibold mb-3">
              What Our Customers Say
            </h2>
            <p className="text-sm text-neutral-600">
              Built on wholesale fabric integrity, modern silhouettes, and honest pricing for every generation.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TESTIMONIALS.map((t) => (
              <div key={t.name} className="bg-white p-7 border border-neutral-200 flex flex-col justify-between gap-6">
                <div className="space-y-3">
                  <div className="flex gap-1 text-[#0A0A0A]">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 fill-[#0A0A0A]" />
                    ))}
                  </div>
                  <p className="text-sm leading-relaxed text-neutral-700">&ldquo;{t.quote}&rdquo;</p>
                </div>
                <div className="pt-4 border-t border-neutral-100">
                  <p className="text-xs font-semibold uppercase tracking-wider">{t.name}</p>
                  <p className="text-[11px] text-neutral-500">{t.city}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Newsletter Section */}
      <section className="py-16 bg-white">
        <div className="max-w-2xl mx-auto px-4 text-center">
          <p className="text-[11px] uppercase tracking-[0.24em] text-neutral-500 mb-2">
            The HD Dispatch
          </p>
          <h2 className="text-3xl font-semibold mb-3">Join Our Member List</h2>
          <p className="text-sm text-neutral-600 mb-6">
            Receive early access to new arrivals, seasonal edits, and exclusive member coupon codes.
          </p>
          <form onSubmit={handleSubscribe} className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="flex-1 h-11 px-4 border border-neutral-300 text-sm focus:border-[#0A0A0A] focus:outline-none"
            />
            <Button type="submit">Subscribe</Button>
          </form>
        </div>
      </section>
    </div>
  );
}
