# HD Men's Collections — Premium Men's Fashion E-Commerce Platform

> **"Premium Style. Trusted Quality. Affordable Prices."**

Full-stack men's fashion e-commerce storefront and secure operations admin console built with **React + TypeScript + Vite + Tailwind CSS**, **Node.js + Express + TypeScript**, and **MySQL 8**, containerized with **Docker Compose & Nginx**.

---

## Key Features

### Customer Storefront
- Minimalist editorial fashion UI inspired by leading international high-street menswear retailers
- 12 curated men's categories (Men's Shirts, T-Shirts, Polo T-Shirts, Jeans, Trousers, Formal Wear, Casual Wear, Traditional Wear, Jackets, Hoodies, Shorts, Accessories)
- Home collections: Hero Banner, New Arrivals, Trending, Best Sellers, Budget-Friendly (Under ₹999), HD Atelier Premium, Seasonal Offers, Featured Products, Testimonials & Newsletter
- Advanced Product Listing filters (Category, Price Range, Size, Colour, Brand, In-Stock Availability, Rating, Sort, Search)
- Product Detail view with interactive hover zoom, live SKU variant selector, stock availability, Add to Cart, Buy Now, Similar Products & Verified Customer Reviews
- Persistent MySQL Cart with promo coupons (`HDWELCOME10`, `FESTIVE20`, `FLAT250`, `PREMIUM15`)
- Transaction-safe Checkout (Cash on Delivery active + Online Payment gateway adapter ready)
- Customer Account Portal: Profile, Orders, Visual Order Tracking Timeline, Wishlist, Saved Addresses, Password Management, Forgot/Reset Password

### Admin Operations Console (`/admin`)
- Separate role-authenticated Admin Portal
- Executive Dashboard: KPI cards, 35-day Sales Overview Chart, Recent Orders & Low-Stock Alerts
- Product & Category Management with local image upload (`multer`) + size/colour SKU variants
- Customer Directory (100 seeded Indian customers) with order history & account activation toggle
- Order Fulfillment Management (`Pending`, `Confirmed`, `Processing`, `Shipped`, `Delivered`, `Cancelled`) with automatic stock restoration on cancellation
- Size-wise & Colour-wise SKU Inventory Management

---

## Database & Seed Data (`hd_mens_collections`)

17 normalized MySQL 8 tables in [`database/init.sql`](database/init.sql):
`users`, `customer_addresses`, `categories`, `products`, `product_images`, `product_variants`, `inventory`, `carts`, `cart_items`, `wishlists`, `wishlist_items`, `orders`, `order_items`, `payments`, `coupons`, `product_reviews`, `admin_users`.

Seed scripts (`database/seeds/`):
- `seed-customers.js`: Inserts **100 fictional Indian customers** (`HDC-0001`..`HDC-0100`), addresses, carts, wishlists & the default admin user
- `seed-products.js`: Inserts **12 categories**, **60 men's fashion products** with multiple images, size/colour SKUs, inventory & 4 promo coupons
- `seed-orders.js`: Inserts **36 sample orders**, payments & verified product reviews

---

## Default Login Credentials (Seeded)

### Admin Console (`/admin/login`)
- **Email:** `admin@hdmenscollections.com`
- **Password:** `Admin@HD2026!`

### Sample Customer (`/login`)
- **Email:** `aarav.sharma.0001@example.in` (through `0100`)
- **Password:** `Customer@123`

---

## Deployment with Docker Compose (Recommended)

1. Copy `.env.example` to `.env` (already pre-configured for local development) and update JWT/DB secrets for production.
2. Start all services (`mysql`, `backend`, `frontend`):
   ```bash
   docker compose up -d --build
   ```
3. Wait ~15-30 seconds for MySQL health check, automatic schema migration, and automatic seeding of 100 customers and 60 products.
4. Access the platform:
   - **Customer Storefront:** http://localhost:3000
   - **Admin Dashboard:** http://localhost:3000/admin/login
   - **Backend API Health:** http://localhost:5000/api/health

To stop and remove containers:
```bash
docker compose down
```
To reset the MySQL volume completely:
```bash
docker compose down -v
```

---

## Local Development Setup (Without Docker)

### Prerequisites
- Node.js 20+
- MySQL 8.0 running on `127.0.0.1:3306`

### 1. Configure Environment
Review `.env` at the project root (`DB_HOST=127.0.0.1`, `DB_USER`, `DB_PASSWORD`, `DB_NAME=hd_mens_collections`).

### 2. Initialize & Seed MySQL
```bash
cd backend
npm install
npm run migrate
npm run seed
```

### 3. Run Backend & Frontend
```bash
# Terminal 1 - Backend (http://localhost:5000)
cd backend
npm run dev

# Terminal 2 - Frontend (http://localhost:5173)
cd frontend
npm install
npm run dev
```

---

## API Documentation

See [API_DOCS.md](API_DOCS.md) for the complete REST API reference.
