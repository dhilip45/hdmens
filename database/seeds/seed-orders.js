const fs = require('fs');
const path = require('path');

function loadModule(pkgName) {
  const localPath = path.resolve(__dirname, `../../backend/node_modules/${pkgName}`);
  if (fs.existsSync(localPath)) {
    return require(localPath);
  }
  return require(pkgName);
}

const dotenv = loadModule('dotenv');
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
const mysql = loadModule('mysql2/promise');

const REVIEW_COMMENTS = [
  ['Impressive fabric quality for the price', 'The stitching and drape feel far more expensive than the price tag. Fits true to size and holds shape after washing.'],
  ['Clean Zara-level minimal fit', 'Very crisp silhouette. I wore it to both office and dinner and got compliments right away.'],
  ['Great value and fast delivery', 'Ordered size M and the fit is spot on. Fabric is breathable for Indian weather.'],
  ['Solid everyday staple', 'Zero loose threads, rich matte colour, and comfortable all day long. Will buy another colour soon.'],
];

async function seedOrders(existingConnection = null) {
  const connection =
    existingConnection ||
    (await mysql.createConnection({
      host: process.env.DB_HOST || '127.0.0.1',
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'hd_mens_collections',
    }));

  try {
    const [orderCount] = await connection.query('SELECT COUNT(*) AS total FROM orders');
    if (orderCount[0].total >= 20) {
      console.log(`[seed-orders] Skipping order seed (${orderCount[0].total} orders already exist).`);
      return;
    }

    const [customers] = await connection.query(
      `SELECT u.id, u.full_name, u.phone, a.id AS address_id, a.address_line1, a.address_line2, a.city, a.state, a.postal_code
       FROM users u
       LEFT JOIN customer_addresses a ON a.user_id = u.id AND a.is_default = 1
       WHERE u.status = 'active'
       ORDER BY u.id ASC
       LIMIT 40`
    );

    const [variants] = await connection.query(
      `SELECT pv.id AS variant_id, pv.product_id, pv.sku, pv.size, pv.color_name,
              p.name AS product_name, p.product_code, p.selling_price
       FROM product_variants pv
       JOIN products p ON p.id = pv.product_id
       ORDER BY pv.id ASC`
    );

    if (customers.length === 0 || variants.length === 0) {
      console.log('[seed-orders] Customers or products missing; skipping order seed.');
      return;
    }

    const statuses = ['Delivered', 'Delivered', 'Delivered', 'Shipped', 'Processing', 'Confirmed', 'Pending', 'Cancelled'];
    const now = Date.now();

    for (let i = 0; i < 36; i++) {
      const cust = customers[i % customers.length];
      const v1 = variants[(i * 7) % variants.length];
      const v2 = variants[(i * 11 + 3) % variants.length];
      const qty1 = (i % 2) + 1;
      const qty2 = i % 3 === 0 ? 1 : 0;

      const subtotal = Number(v1.selling_price) * qty1 + (qty2 > 0 ? Number(v2.selling_price) * qty2 : 0);
      const discountAmount = i % 4 === 0 ? Number((subtotal * 0.1).toFixed(2)) : 0;
      const shippingFee = subtotal - discountAmount >= 999 ? 0 : 79;
      const taxAmount = Number(((subtotal - discountAmount) * 0.05).toFixed(2));
      const totalAmount = Number((subtotal - discountAmount + shippingFee + taxAmount).toFixed(2));

      const status = statuses[i % statuses.length];
      const paymentMethod = i % 5 === 0 ? 'ONLINE' : 'COD';
      const paymentStatus =
        status === 'Delivered' || paymentMethod === 'ONLINE'
          ? status === 'Cancelled'
            ? 'Refunded'
            : 'Paid'
          : 'Pending';

      const daysAgo = 35 - i;
      const createdAt = new Date(now - daysAgo * 86400000);
      const orderNumber = `HD-${createdAt.getFullYear()}-${String(1001 + i)}`;

      const [orderRes] = await connection.query(
        `INSERT INTO orders (
           order_number, user_id, address_id, shipping_name, shipping_phone,
           shipping_address_line1, shipping_address_line2, shipping_city, shipping_state, shipping_postal_code,
           shipping_country, subtotal, discount_amount, shipping_fee, tax_amount, total_amount,
           coupon_code, order_status, payment_method, payment_status, created_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'India', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE order_status = VALUES(order_status)`,
        [
          orderNumber,
          cust.id,
          cust.address_id || null,
          cust.full_name,
          cust.phone,
          cust.address_line1 || '42 MG Road',
          cust.address_line2 || 'Near City Mall',
          cust.city || 'Mumbai',
          cust.state || 'Maharashtra',
          cust.postal_code || '400001',
          subtotal,
          discountAmount,
          shippingFee,
          taxAmount,
          totalAmount,
          discountAmount > 0 ? 'HDWELCOME10' : null,
          status,
          paymentMethod,
          paymentStatus,
          createdAt,
        ]
      );

      if (orderRes.insertId) {
        const orderId = orderRes.insertId;
        await connection.query(
          `INSERT INTO order_items (order_id, product_id, variant_id, product_name, product_code, sku, size, color_name, unit_price, quantity, total_price)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            orderId,
            v1.product_id,
            v1.variant_id,
            v1.product_name,
            v1.product_code,
            v1.sku,
            v1.size,
            v1.color_name,
            v1.selling_price,
            qty1,
            Number(v1.selling_price) * qty1,
          ]
        );

        if (qty2 > 0) {
          await connection.query(
            `INSERT INTO order_items (order_id, product_id, variant_id, product_name, product_code, sku, size, color_name, unit_price, quantity, total_price)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              orderId,
              v2.product_id,
              v2.variant_id,
              v2.product_name,
              v2.product_code,
              v2.sku,
              v2.size,
              v2.color_name,
              v2.selling_price,
              qty2,
              Number(v2.selling_price) * qty2,
            ]
          );
        }

        await connection.query(
          `INSERT INTO payments (order_id, user_id, payment_method, gateway_name, transaction_reference, amount, currency, status, paid_at)
           VALUES (?, ?, ?, ?, ?, ?, 'INR', ?, ?)`,
          [
            orderId,
            cust.id,
            paymentMethod,
            paymentMethod === 'COD' ? 'cash_on_delivery' : 'razorpay_ready',
            `TXN-${orderNumber}`,
            totalAmount,
            paymentStatus,
            paymentStatus === 'Paid' ? createdAt : null,
          ]
        );
      }
    }

    // Seed verified product reviews
    const [products] = await connection.query('SELECT id FROM products ORDER BY id ASC LIMIT 30');
    for (let i = 0; i < products.length; i++) {
      const cust1 = customers[i % customers.length];
      const cust2 = customers[(i + 5) % customers.length];
      const r1 = REVIEW_COMMENTS[i % REVIEW_COMMENTS.length];
      const r2 = REVIEW_COMMENTS[(i + 1) % REVIEW_COMMENTS.length];

      await connection.query(
        `INSERT IGNORE INTO product_reviews (product_id, user_id, rating, title, comment, is_verified_purchase)
         VALUES (?, ?, ?, ?, ?, 1), (?, ?, ?, ?, ?, 1)`,
        [
          products[i].id, cust1.id, 5, r1[0], r1[1],
          products[i].id, cust2.id, 4, r2[0], r2[1],
        ]
      );
    }

    console.log('[seed-orders] Inserted 36 sample orders, payments & product reviews.');
  } finally {
    if (!existingConnection) {
      await connection.end();
    }
  }
}

if (require.main === module) {
  seedOrders()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[seed-orders] Failed:', err);
      process.exit(1);
    });
}

module.exports = { seedOrders };
