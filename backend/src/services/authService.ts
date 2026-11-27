import crypto from 'crypto';
import { ResultSetHeader, RowDataPacket } from 'mysql2';
import { getPool } from '../config/database';
import { hashPassword, signCustomerToken, verifyPassword } from '../utils/auth';
import { AppError } from '../utils/errors';

export async function registerCustomer(input: {
  fullName: string;
  email: string;
  phone: string;
  password: string;
}) {
  const pool = getPool();
  const normalizedEmail = input.email.toLowerCase();

  const [existing] = await pool.query<RowDataPacket[]>(
    'SELECT id, email, phone FROM users WHERE email = ? OR phone = ? LIMIT 1',
    [normalizedEmail, input.phone]
  );

  if (existing.length > 0) {
    if (existing[0].email === normalizedEmail) {
      throw new AppError('An account with this email already exists.', 409, 'EMAIL_EXISTS');
    }
    throw new AppError('An account with this phone number already exists.', 409, 'PHONE_EXISTS');
  }

  const passwordHash = await hashPassword(input.password);
  const tempCode = `HDC-${Date.now().toString().slice(-6)}`;

  const [result] = await pool.query<ResultSetHeader>(
    `INSERT INTO users (customer_code, full_name, email, phone, password_hash, status)
     VALUES (?, ?, ?, ?, ?, 'active')`,
    [tempCode, input.fullName, normalizedEmail, input.phone, passwordHash]
  );

  const userId = result.insertId;
  const customerCode = `HDC-${String(userId).padStart(4, '0')}`;
  await pool.query('UPDATE users SET customer_code = ? WHERE id = ?', [customerCode, userId]);
  await pool.query('INSERT IGNORE INTO carts (user_id) VALUES (?)', [userId]);
  await pool.query('INSERT IGNORE INTO wishlists (user_id) VALUES (?)', [userId]);

  const token = signCustomerToken({
    sub: userId,
    email: normalizedEmail,
    type: 'customer',
  });

  return {
    token,
    user: {
      id: userId,
      customerCode,
      fullName: input.fullName,
      email: normalizedEmail,
      phone: input.phone,
      status: 'active' as const,
    },
  };
}

export async function loginCustomer(input: { email: string; password: string }) {
  const pool = getPool();
  const normalizedEmail = input.email.toLowerCase();

  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT id, customer_code, full_name, email, phone, password_hash, status FROM users WHERE email = ? LIMIT 1',
    [normalizedEmail]
  );

  if (rows.length === 0) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  const user = rows[0];
  if (user.status !== 'active') {
    throw new AppError('Your account has been deactivated. Please contact support.', 403, 'ACCOUNT_INACTIVE');
  }

  const valid = await verifyPassword(input.password, user.password_hash);
  if (!valid) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  const token = signCustomerToken({
    sub: user.id,
    email: user.email,
    type: 'customer',
  });

  return {
    token,
    user: {
      id: user.id,
      customerCode: user.customer_code,
      fullName: user.full_name,
      email: user.email,
      phone: user.phone,
      status: user.status,
    },
  };
}

export async function forgotPassword(email: string) {
  const pool = getPool();
  const normalizedEmail = email.toLowerCase();

  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT id, email FROM users WHERE email = ? LIMIT 1',
    [normalizedEmail]
  );

  if (rows.length === 0) {
    return {
      message: 'If an account matches this email, password reset instructions have been generated.',
      resetToken: null,
    };
  }

  const rawToken = crypto.randomBytes(24).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000);

  await pool.query(
    'UPDATE users SET reset_token_hash = ?, reset_token_expires_at = ? WHERE id = ?',
    [tokenHash, expiresAt, rows[0].id]
  );

  return {
    message: 'Password reset token generated. Use it within 30 minutes to reset your password.',
    // Returned in dev/demo mode so the full flow can be tested without an external SMTP server.
    resetToken: process.env.NODE_ENV === 'production' ? undefined : rawToken,
  };
}

export async function resetPassword(token: string, newPassword: string) {
  const pool = getPool();
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT id FROM users WHERE reset_token_hash = ? AND reset_token_expires_at > NOW() LIMIT 1',
    [tokenHash]
  );

  if (rows.length === 0) {
    throw new AppError('Invalid or expired password reset token.', 400, 'INVALID_RESET_TOKEN');
  }

  const passwordHash = await hashPassword(newPassword);
  await pool.query(
    'UPDATE users SET password_hash = ?, reset_token_hash = NULL, reset_token_expires_at = NULL WHERE id = ?',
    [passwordHash, rows[0].id]
  );

  return { message: 'Password has been reset successfully. You may now log in.' };
}

export async function getCustomerProfile(userId: number) {
  const pool = getPool();
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT id, customer_code, full_name, email, phone, status, created_at FROM users WHERE id = ? LIMIT 1',
    [userId]
  );
  if (rows.length === 0) {
    throw new AppError('Customer profile not found.', 404, 'NOT_FOUND');
  }
  const u = rows[0];
  return {
    id: u.id,
    customerCode: u.customer_code,
    fullName: u.full_name,
    email: u.email,
    phone: u.phone,
    status: u.status,
    createdAt: u.created_at,
  };
}

export async function updateCustomerProfile(userId: number, data: { fullName: string; phone: string }) {
  const pool = getPool();
  const [dup] = await pool.query<RowDataPacket[]>(
    'SELECT id FROM users WHERE phone = ? AND id <> ? LIMIT 1',
    [data.phone, userId]
  );
  if (dup.length > 0) {
    throw new AppError('Phone number is already registered with another account.', 409, 'PHONE_EXISTS');
  }
  await pool.query('UPDATE users SET full_name = ?, phone = ? WHERE id = ?', [
    data.fullName,
    data.phone,
    userId,
  ]);
  return getCustomerProfile(userId);
}

export async function changeCustomerPassword(
  userId: number,
  currentPassword: string,
  newPassword: string
) {
  const pool = getPool();
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT password_hash FROM users WHERE id = ? LIMIT 1',
    [userId]
  );
  if (rows.length === 0) {
    throw new AppError('User not found.', 404, 'NOT_FOUND');
  }
  const matches = await verifyPassword(currentPassword, rows[0].password_hash);
  if (!matches) {
    throw new AppError('Current password is incorrect.', 400, 'INVALID_PASSWORD');
  }
  const nextHash = await hashPassword(newPassword);
  await pool.query('UPDATE users SET password_hash = ? WHERE id = ?', [nextHash, userId]);
  return { message: 'Password updated successfully.' };
}

export async function listAddresses(userId: number) {
  const [rows] = await getPool().query<RowDataPacket[]>(
    `SELECT id, full_name, phone, address_line1, address_line2, city, state, postal_code, country, address_type, is_default
     FROM customer_addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC`,
    [userId]
  );
  return rows.map((r) => ({
    id: r.id,
    fullName: r.full_name,
    phone: r.phone,
    addressLine1: r.address_line1,
    addressLine2: r.address_line2,
    city: r.city,
    state: r.state,
    postalCode: r.postal_code,
    country: r.country,
    addressType: r.address_type,
    isDefault: Boolean(r.is_default),
  }));
}

export async function createAddress(
  userId: number,
  data: {
    fullName: string;
    phone: string;
    addressLine1: string;
    addressLine2?: string | null;
    city: string;
    state: string;
    postalCode: string;
    country: string;
    addressType: 'home' | 'work' | 'other';
    isDefault: boolean;
  }
) {
  const pool = getPool();
  if (data.isDefault) {
    await pool.query('UPDATE customer_addresses SET is_default = 0 WHERE user_id = ?', [userId]);
  }
  const [res] = await pool.query<ResultSetHeader>(
    `INSERT INTO customer_addresses
     (user_id, full_name, phone, address_line1, address_line2, city, state, postal_code, country, address_type, is_default)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      userId,
      data.fullName,
      data.phone,
      data.addressLine1,
      data.addressLine2 || null,
      data.city,
      data.state,
      data.postalCode,
      data.country || 'India',
      data.addressType,
      data.isDefault ? 1 : 0,
    ]
  );
  const all = await listAddresses(userId);
  return all.find((a) => a.id === res.insertId) || all[0];
}

export async function updateAddress(
  userId: number,
  addressId: number,
  data: {
    fullName: string;
    phone: string;
    addressLine1: string;
    addressLine2?: string | null;
    city: string;
    state: string;
    postalCode: string;
    country: string;
    addressType: 'home' | 'work' | 'other';
    isDefault: boolean;
  }
) {
  const pool = getPool();
  const [existing] = await pool.query<RowDataPacket[]>(
    'SELECT id FROM customer_addresses WHERE id = ? AND user_id = ? LIMIT 1',
    [addressId, userId]
  );
  if (existing.length === 0) {
    throw new AppError('Address not found.', 404, 'NOT_FOUND');
  }
  if (data.isDefault) {
    await pool.query('UPDATE customer_addresses SET is_default = 0 WHERE user_id = ?', [userId]);
  }
  await pool.query(
    `UPDATE customer_addresses
     SET full_name = ?, phone = ?, address_line1 = ?, address_line2 = ?, city = ?, state = ?, postal_code = ?, country = ?, address_type = ?, is_default = ?
     WHERE id = ? AND user_id = ?`,
    [
      data.fullName,
      data.phone,
      data.addressLine1,
      data.addressLine2 || null,
      data.city,
      data.state,
      data.postalCode,
      data.country || 'India',
      data.addressType,
      data.isDefault ? 1 : 0,
      addressId,
      userId,
    ]
  );
  return listAddresses(userId);
}

export async function deleteAddress(userId: number, addressId: number) {
  const [res] = await getPool().query<ResultSetHeader>(
    'DELETE FROM customer_addresses WHERE id = ? AND user_id = ?',
    [addressId, userId]
  );
  if (res.affectedRows === 0) {
    throw new AppError('Address not found.', 404, 'NOT_FOUND');
  }
  return listAddresses(userId);
}

export async function getWishlist(userId: number) {
  const pool = getPool();
  await pool.query('INSERT IGNORE INTO wishlists (user_id) VALUES (?)', [userId]);

  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT p.id, p.product_code, p.name, p.slug, p.brand, p.original_price, p.selling_price,
            p.discount_percentage, p.rating_avg, p.rating_count, c.name AS category_name, c.slug AS category_slug,
            (SELECT image_url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.is_primary DESC, pi.sort_order ASC LIMIT 1) AS primary_image,
            COALESCE((SELECT SUM(inv.stock_quantity) FROM inventory inv WHERE inv.product_id = p.id), 0) AS total_stock
     FROM wishlist_items wi
     JOIN wishlists w ON w.id = wi.wishlist_id
     JOIN products p ON p.id = wi.product_id
     JOIN categories c ON c.id = p.category_id
     WHERE w.user_id = ? AND p.is_active = 1
     ORDER BY wi.created_at DESC`,
    [userId]
  );

  return rows.map((r) => ({
    id: r.id,
    productCode: r.product_code,
    name: r.name,
    slug: r.slug,
    brand: r.brand,
    originalPrice: Number(r.original_price),
    sellingPrice: Number(r.selling_price),
    discountPercentage: Number(r.discount_percentage),
    ratingAvg: Number(r.rating_avg),
    ratingCount: Number(r.rating_count),
    categoryName: r.category_name,
    categorySlug: r.category_slug,
    primaryImage: r.primary_image,
    inStock: Number(r.total_stock) > 0,
  }));
}

export async function toggleWishlistItem(userId: number, productId: number) {
  const pool = getPool();
  await pool.query('INSERT IGNORE INTO wishlists (user_id) VALUES (?)', [userId]);
  const [wRows] = await pool.query<RowDataPacket[]>('SELECT id FROM wishlists WHERE user_id = ? LIMIT 1', [
    userId,
  ]);
  const wishlistId = wRows[0].id;

  const [existing] = await pool.query<RowDataPacket[]>(
    'SELECT id FROM wishlist_items WHERE wishlist_id = ? AND product_id = ? LIMIT 1',
    [wishlistId, productId]
  );

  let wishlisted = false;
  if (existing.length > 0) {
    await pool.query('DELETE FROM wishlist_items WHERE id = ?', [existing[0].id]);
    wishlisted = false;
  } else {
    const [prod] = await pool.query<RowDataPacket[]>('SELECT id FROM products WHERE id = ? LIMIT 1', [productId]);
    if (prod.length === 0) {
      throw new AppError('Product not found.', 404, 'NOT_FOUND');
    }
    await pool.query('INSERT INTO wishlist_items (wishlist_id, product_id) VALUES (?, ?)', [
      wishlistId,
      productId,
    ]);
    wishlisted = true;
  }

  return { wishlisted, items: await getWishlist(userId) };
}
