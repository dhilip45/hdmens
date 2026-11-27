import { RowDataPacket } from 'mysql2';
import { getPool, withTransaction } from '../config/database';
import { signAdminToken, verifyPassword } from '../utils/auth';
import { AppError } from '../utils/errors';
import { parsePagination } from '../utils/pagination';
import { getOrderDetails } from './orderService';

export async function loginAdmin(email: string, password: string) {
  const pool = getPool();
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT id, full_name, email, password_hash, role, is_active FROM admin_users WHERE email = ? LIMIT 1',
    [email.toLowerCase()]
  );

  if (rows.length === 0) {
    throw new AppError('Invalid admin email or password.', 401, 'INVALID_ADMIN_CREDENTIALS');
  }

  const admin = rows[0];
  if (!admin.is_active) {
    throw new AppError('Admin account is inactive.', 403, 'ADMIN_INACTIVE');
  }

  const ok = await verifyPassword(password, admin.password_hash);
  if (!ok) {
    throw new AppError('Invalid admin email or password.', 401, 'INVALID_ADMIN_CREDENTIALS');
  }

  await pool.query('UPDATE admin_users SET last_login_at = NOW() WHERE id = ?', [admin.id]);

  const token = signAdminToken({
    sub: admin.id,
    email: admin.email,
    role: admin.role,
    type: 'admin',
  });

  return {
    token,
    admin: {
      id: admin.id,
      fullName: admin.full_name,
      email: admin.email,
      role: admin.role,
    },
  };
}

export async function getAdminDashboard() {
  const pool = getPool();

  const [[custCount]] = await pool.query<RowDataPacket[]>('SELECT COUNT(*) AS total FROM users');
  const [[prodCount]] = await pool.query<RowDataPacket[]>(
    'SELECT COUNT(*) AS total FROM products WHERE is_active = 1'
  );
  const [[orderStats]] = await pool.query<RowDataPacket[]>(
    `SELECT COUNT(*) AS total_orders,
            COALESCE(SUM(CASE WHEN order_status <> 'Cancelled' THEN total_amount ELSE 0 END), 0) AS total_revenue,
            SUM(CASE WHEN order_status = 'Pending' THEN 1 ELSE 0 END) AS pending_orders,
            SUM(CASE WHEN order_status = 'Delivered' THEN 1 ELSE 0 END) AS completed_orders
     FROM orders`
  );

  const [lowStockRows] = await pool.query<RowDataPacket[]>(
    `SELECT inv.id, inv.variant_id, inv.stock_quantity, inv.low_stock_threshold,
            pv.sku, pv.size, pv.color_name,
            p.id AS product_id, p.name AS product_name, p.product_code
     FROM inventory inv
     JOIN product_variants pv ON pv.id = inv.variant_id
     JOIN products p ON p.id = inv.product_id
     WHERE inv.stock_quantity <= inv.low_stock_threshold AND p.is_active = 1
     ORDER BY inv.stock_quantity ASC
     LIMIT 12`
  );

  const [recentOrders] = await pool.query<RowDataPacket[]>(
    `SELECT o.id, o.order_number, o.shipping_name, o.total_amount, o.order_status, o.payment_method, o.payment_status, o.created_at,
            u.email AS customer_email
     FROM orders o
     JOIN users u ON u.id = o.user_id
     ORDER BY o.created_at DESC
     LIMIT 8`
  );

  const [salesChartRows] = await pool.query<RowDataPacket[]>(
    `SELECT DATE_FORMAT(created_at, '%Y-%m-%d') AS date_label,
            COUNT(*) AS order_count,
            COALESCE(SUM(CASE WHEN order_status <> 'Cancelled' THEN total_amount ELSE 0 END), 0) AS revenue
     FROM orders
     WHERE created_at >= DATE_SUB(NOW(), INTERVAL 35 DAY)
     GROUP BY DATE_FORMAT(created_at, '%Y-%m-%d')
     ORDER BY date_label ASC`
  );

  return {
    metrics: {
      totalCustomers: Number(custCount.total),
      totalProducts: Number(prodCount.total),
      totalOrders: Number(orderStats.total_orders),
      totalRevenue: Number(orderStats.total_revenue),
      pendingOrders: Number(orderStats.pending_orders || 0),
      completedOrders: Number(orderStats.completed_orders || 0),
      lowStockCount: lowStockRows.length,
    },
    lowStockProducts: lowStockRows.map((r) => ({
      inventoryId: r.id,
      variantId: r.variant_id,
      productId: r.product_id,
      productName: r.product_name,
      productCode: r.product_code,
      sku: r.sku,
      size: r.size,
      colorName: r.color_name,
      stockQuantity: Number(r.stock_quantity),
      lowStockThreshold: Number(r.low_stock_threshold),
    })),
    recentOrders: recentOrders.map((o) => ({
      id: o.id,
      orderNumber: o.order_number,
      customerName: o.shipping_name,
      customerEmail: o.customer_email,
      totalAmount: Number(o.total_amount),
      orderStatus: o.order_status,
      paymentMethod: o.payment_method,
      paymentStatus: o.payment_status,
      createdAt: o.created_at,
    })),
    salesOverview: salesChartRows.map((s) => ({
      date: s.date_label,
      orders: Number(s.order_count),
      revenue: Number(s.revenue),
    })),
  };
}

export async function listCustomers(query: Record<string, unknown>) {
  const pool = getPool();
  const { page, limit, offset } = parsePagination(query, 20, 100);
  const search = query.search ? `%${String(query.search).trim()}%` : null;
  const status = query.status ? String(query.status) : null;

  const conditions: string[] = [];
  const params: unknown[] = [];

  if (search) {
    conditions.push('(u.full_name LIKE ? OR u.email LIKE ? OR u.phone LIKE ? OR u.customer_code LIKE ?)');
    params.push(search, search, search, search);
  }
  if (status === 'active' || status === 'inactive') {
    conditions.push('u.status = ?');
    params.push(status);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const [[countRow]] = await pool.query<RowDataPacket[]>(
    `SELECT COUNT(*) AS total FROM users u ${where}`,
    params
  );

  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT u.id, u.customer_code, u.full_name, u.email, u.phone, u.status, u.created_at,
            COUNT(o.id) AS order_count,
            COALESCE(SUM(CASE WHEN o.order_status <> 'Cancelled' THEN o.total_amount ELSE 0 END), 0) AS total_spent
     FROM users u
     LEFT JOIN orders o ON o.user_id = u.id
     ${where}
     GROUP BY u.id
     ORDER BY u.id ASC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  const total = Number(countRow.total);
  return {
    items: rows.map((r) => ({
      id: r.id,
      customerCode: r.customer_code,
      fullName: r.full_name,
      email: r.email,
      phone: r.phone,
      status: r.status,
      createdAt: r.created_at,
      orderCount: Number(r.order_count),
      totalSpent: Number(r.total_spent),
    })),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function getCustomerById(customerId: number) {
  const pool = getPool();
  const [users] = await pool.query<RowDataPacket[]>(
    'SELECT id, customer_code, full_name, email, phone, status, created_at FROM users WHERE id = ? LIMIT 1',
    [customerId]
  );
  if (users.length === 0) {
    throw new AppError('Customer not found.', 404, 'CUSTOMER_NOT_FOUND');
  }
  const u = users[0];

  const [addresses] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM customer_addresses WHERE user_id = ? ORDER BY is_default DESC',
    [customerId]
  );

  const [orders] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC',
    [customerId]
  );

  return {
    id: u.id,
    customerCode: u.customer_code,
    fullName: u.full_name,
    email: u.email,
    phone: u.phone,
    status: u.status,
    createdAt: u.created_at,
    addresses: addresses.map((a) => ({
      id: a.id,
      fullName: a.full_name,
      phone: a.phone,
      addressLine1: a.address_line1,
      addressLine2: a.address_line2,
      city: a.city,
      state: a.state,
      postalCode: a.postal_code,
      country: a.country,
      addressType: a.address_type,
      isDefault: Boolean(a.is_default),
    })),
    orders: orders.map((o) => ({
      id: o.id,
      orderNumber: o.order_number,
      totalAmount: Number(o.total_amount),
      orderStatus: o.order_status,
      paymentMethod: o.payment_method,
      paymentStatus: o.payment_status,
      createdAt: o.created_at,
    })),
  };
}

export async function updateCustomerStatus(customerId: number, status: 'active' | 'inactive') {
  const [rows] = await getPool().query<RowDataPacket[]>('SELECT id FROM users WHERE id = ? LIMIT 1', [
    customerId,
  ]);
  if (rows.length === 0) {
    throw new AppError('Customer not found.', 404, 'CUSTOMER_NOT_FOUND');
  }
  await getPool().query('UPDATE users SET status = ? WHERE id = ?', [status, customerId]);
  return getCustomerById(customerId);
}

export async function listAdminOrders(query: Record<string, unknown>) {
  const pool = getPool();
  const { page, limit, offset } = parsePagination(query, 20, 100);
  const status = query.status ? String(query.status) : null;
  const search = query.search ? `%${String(query.search).trim()}%` : null;

  const conditions: string[] = [];
  const params: unknown[] = [];
  if (status && status !== 'All') {
    conditions.push('o.order_status = ?');
    params.push(status);
  }
  if (search) {
    conditions.push('(o.order_number LIKE ? OR o.shipping_name LIKE ? OR u.email LIKE ?)');
    params.push(search, search, search);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const [[countRow]] = await pool.query<RowDataPacket[]>(
    `SELECT COUNT(*) AS total FROM orders o JOIN users u ON u.id = o.user_id ${where}`,
    params
  );

  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT o.*, u.email AS customer_email, u.customer_code,
            (SELECT COUNT(*) FROM order_items oi WHERE oi.order_id = o.id) AS item_count
     FROM orders o
     JOIN users u ON u.id = o.user_id
     ${where}
     ORDER BY o.created_at DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  const total = Number(countRow.total);
  return {
    items: rows.map((o) => ({
      id: o.id,
      orderNumber: o.order_number,
      customerCode: o.customer_code,
      customerEmail: o.customer_email,
      shippingName: o.shipping_name,
      shippingPhone: o.shipping_phone,
      shippingCity: o.shipping_city,
      totalAmount: Number(o.total_amount),
      orderStatus: o.order_status,
      paymentMethod: o.payment_method,
      paymentStatus: o.payment_status,
      itemCount: Number(o.item_count),
      createdAt: o.created_at,
    })),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function updateAdminOrderStatus(
  orderId: number,
  orderStatus: 'Pending' | 'Confirmed' | 'Processing' | 'Shipped' | 'Delivered' | 'Cancelled',
  paymentStatus?: 'Pending' | 'Paid' | 'Failed' | 'Refunded'
) {
  await withTransaction(async (conn) => {
    const [rows] = await conn.query<RowDataPacket[]>(
      'SELECT id, order_status, payment_method, payment_status FROM orders WHERE id = ? FOR UPDATE',
      [orderId]
    );
    if (rows.length === 0) {
      throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');
    }
    const current = rows[0];

    // If transitioning into Cancelled from a non-cancelled status, restore stock
    if (orderStatus === 'Cancelled' && current.order_status !== 'Cancelled') {
      const [items] = await conn.query<RowDataPacket[]>(
        'SELECT variant_id, quantity FROM order_items WHERE order_id = ?',
        [orderId]
      );
      for (const item of items) {
        await conn.query('UPDATE inventory SET stock_quantity = stock_quantity + ? WHERE variant_id = ?', [
          item.quantity,
          item.variant_id,
        ]);
      }
    }

    let nextPaymentStatus = paymentStatus || current.payment_status;
    if (orderStatus === 'Delivered' && current.payment_method === 'COD' && !paymentStatus) {
      nextPaymentStatus = 'Paid';
    } else if (orderStatus === 'Cancelled' && current.payment_status === 'Paid' && !paymentStatus) {
      nextPaymentStatus = 'Refunded';
    }

    await conn.query('UPDATE orders SET order_status = ?, payment_status = ? WHERE id = ?', [
      orderStatus,
      nextPaymentStatus,
      orderId,
    ]);
    await conn.query(
      'UPDATE payments SET status = ?, paid_at = IF(? = "Paid" AND paid_at IS NULL, NOW(), paid_at) WHERE order_id = ?',
      [nextPaymentStatus, nextPaymentStatus, orderId]
    );
  });

  return getOrderDetails(orderId);
}

export async function listInventory(query: Record<string, unknown>) {
  const pool = getPool();
  const { page, limit, offset } = parsePagination(query, 25, 100);
  const lowStockOnly = query.lowStockOnly === 'true';
  const search = query.search ? `%${String(query.search).trim()}%` : null;

  const conditions: string[] = ['p.is_active = 1'];
  const params: unknown[] = [];

  if (lowStockOnly) {
    conditions.push('inv.stock_quantity <= inv.low_stock_threshold');
  }
  if (search) {
    conditions.push('(p.name LIKE ? OR p.product_code LIKE ? OR pv.sku LIKE ?)');
    params.push(search, search, search);
  }

  const where = `WHERE ${conditions.join(' AND ')}`;
  const [[countRow]] = await pool.query<RowDataPacket[]>(
    `SELECT COUNT(*) AS total
     FROM inventory inv
     JOIN product_variants pv ON pv.id = inv.variant_id
     JOIN products p ON p.id = inv.product_id
     ${where}`,
    params
  );

  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT inv.id AS inventory_id, inv.variant_id, inv.stock_quantity, inv.reserved_quantity, inv.low_stock_threshold, inv.updated_at,
            pv.sku, pv.size, pv.color_name, pv.color_hex,
            p.id AS product_id, p.product_code, p.name AS product_name, c.name AS category_name
     FROM inventory inv
     JOIN product_variants pv ON pv.id = inv.variant_id
     JOIN products p ON p.id = inv.product_id
     JOIN categories c ON c.id = p.category_id
     ${where}
     ORDER BY (inv.stock_quantity <= inv.low_stock_threshold) DESC, inv.stock_quantity ASC, p.id ASC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  const total = Number(countRow.total);
  return {
    items: rows.map((r) => ({
      inventoryId: r.inventory_id,
      variantId: r.variant_id,
      productId: r.product_id,
      productCode: r.product_code,
      productName: r.product_name,
      categoryName: r.category_name,
      sku: r.sku,
      size: r.size,
      colorName: r.color_name,
      colorHex: r.color_hex,
      stockQuantity: Number(r.stock_quantity),
      reservedQuantity: Number(r.reserved_quantity),
      lowStockThreshold: Number(r.low_stock_threshold),
      isLowStock: Number(r.stock_quantity) <= Number(r.low_stock_threshold),
      updatedAt: r.updated_at,
    })),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function updateInventoryStock(
  variantId: number,
  stockQuantity: number,
  lowStockThreshold?: number
) {
  const pool = getPool();
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT id, low_stock_threshold FROM inventory WHERE variant_id = ? LIMIT 1',
    [variantId]
  );
  if (rows.length === 0) {
    throw new AppError('Inventory record not found.', 404, 'INVENTORY_NOT_FOUND');
  }

  const nextThreshold = lowStockThreshold ?? Number(rows[0].low_stock_threshold);
  await pool.query(
    'UPDATE inventory SET stock_quantity = ?, low_stock_threshold = ? WHERE variant_id = ?',
    [stockQuantity, nextThreshold, variantId]
  );

  return { variantId, stockQuantity, lowStockThreshold: nextThreshold };
}
