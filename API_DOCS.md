# HD Men's Collections — REST API Documentation

Base URL: `http://localhost:5000/api` (or `http://localhost:3000/api` through Nginx)

All responses use the envelope:
```json
{
  "success": true,
  "data": {}
}
```
Errors return `{ "success": false, "error": { "code": "...", "message": "..." } }`.

---

## 1. Health Check
- `GET /api/health` — Returns API and MySQL database connectivity status.

## 2. Customer Authentication & Account
- `POST /api/auth/register` — `{ fullName, email, phone, password }` → creates customer, cart & wishlist, returns `{ token, user }`
- `POST /api/auth/login` — `{ email, password }` → returns `{ token, user }`
- `POST /api/auth/logout` — Stateless logout confirmation
- `POST /api/auth/forgot-password` — `{ email }` → generates 30-minute reset token
- `POST /api/auth/reset-password` — `{ token, newPassword }`
- `GET /api/auth/profile` 🔒 Customer JWT
- `PUT /api/auth/profile` 🔒 `{ fullName, phone }`
- `PUT /api/auth/change-password` 🔒 `{ currentPassword, newPassword }`
- `GET /api/auth/addresses` 🔒
- `POST /api/auth/addresses` 🔒
- `PUT /api/auth/addresses/:id` 🔒
- `DELETE /api/auth/addresses/:id` 🔒
- `GET /api/auth/wishlist` 🔒
- `POST /api/auth/wishlist/:productId` 🔒 — Toggles wishlist item

## 3. Categories & Products
- `GET /api/categories` — Lists all categories with product counts
- `POST /api/categories` 🔐 Admin JWT — Creates a category
- `GET /api/products` — Query params: `search`, `category`, `collection`, `size`, `color`, `brand`, `minPrice`, `maxPrice`, `inStock`, `minRating`, `sort`, `page`, `limit`
- `GET /api/products/:id` — Accepts numeric `id` or `slug`; returns product, images, variants + stock, reviews, similar products
- `POST /api/products` 🔐 Admin JWT — Create product with images & variants/inventory
- `PUT /api/products/:id` 🔐 Admin JWT — Update product, images & variants/inventory
- `DELETE /api/products/:id` 🔐 Admin JWT — Delete (or archive if historical orders exist)
- `POST /api/products/upload` 🔐 Admin JWT (`multipart/form-data`, field `image`) — Returns `{ imageUrl }`
- `POST /api/products/:id/reviews` 🔒 Customer JWT — `{ rating, title, comment }`

## 4. Cart & Coupons
- `GET /api/coupons/active` — Lists active promo codes (`HDWELCOME10`, `FESTIVE20`, `FLAT250`, `PREMIUM15`)
- `GET /api/cart` 🔒
- `POST /api/cart/items` 🔒 `{ productId, variantId, quantity }`
- `PUT /api/cart/items/:id` 🔒 `{ quantity }`
- `DELETE /api/cart/items/:id` 🔒
- `POST /api/cart/coupon` 🔒 `{ code }` (send empty string to remove)

## 5. Orders
- `POST /api/orders` 🔒 `{ addressId | shippingAddress, paymentMethod: 'COD' | 'ONLINE', couponCode?, notes?, directItems? }` — Transaction-safe order creation with row-locked inventory deduction
- `GET /api/orders` 🔒 — Customer order history
- `GET /api/orders/:id` 🔒 — Single customer order + payment details

## 6. Customers (Admin)
- `GET /api/customers` 🔐 Admin JWT — Paginated & searchable directory (`search`, `status`, `page`, `limit`)
- `GET /api/customers/:id` 🔐 Admin JWT — Customer details, addresses & order history
- `PATCH /api/customers/:id/status` 🔐 Admin JWT `{ status: 'active' | 'inactive' }`

## 7. Admin Operations
- `POST /api/admin/login` — `{ email, password }` → returns Admin JWT
- `GET /api/admin/me` 🔐 Admin JWT
- `GET /api/admin/dashboard` 🔐 Admin JWT — KPI metrics, low-stock alerts, recent orders, 35-day sales overview
- `GET /api/admin/orders` 🔐 Admin JWT (`status`, `search`, `page`, `limit`)
- `GET /api/admin/orders/:id` 🔐 Admin JWT
- `PUT /api/admin/orders/:id/status` 🔐 Admin JWT (`super_admin` / `manager`) `{ orderStatus, paymentStatus? }` — Restores inventory automatically when cancelled
- `GET /api/admin/inventory` 🔐 Admin JWT (`lowStockOnly`, `search`, `page`, `limit`)
- `PUT /api/admin/inventory/:variantId` 🔐 Admin JWT `{ stockQuantity, lowStockThreshold? }`
