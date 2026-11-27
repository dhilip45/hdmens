import { ResultSetHeader, RowDataPacket } from 'mysql2';
import { getPool } from '../config/database';
import { AppError } from '../utils/errors';

export async function calculateCartTotals(
  subtotal: number,
  couponCode: string | null | undefined
) {
  let discountAmount = 0;
  let appliedCoupon: { code: string; description: string } | null = null;

  if (couponCode && subtotal > 0) {
    const [coupons] = await getPool().query<RowDataPacket[]>(
      `SELECT * FROM coupons
       WHERE code = ? AND is_active = 1 AND valid_from <= NOW() AND valid_until >= NOW()
         AND (usage_limit IS NULL OR used_count < usage_limit)
       LIMIT 1`,
      [couponCode.toUpperCase()]
    );
    if (coupons.length > 0) {
      const c = coupons[0];
      if (subtotal >= Number(c.min_order_amount)) {
        if (c.discount_type === 'percentage') {
          discountAmount = (subtotal * Number(c.discount_value)) / 100;
          if (c.max_discount_amount) {
            discountAmount = Math.min(discountAmount, Number(c.max_discount_amount));
          }
        } else {
          discountAmount = Math.min(subtotal, Number(c.discount_value));
        }
        discountAmount = Number(discountAmount.toFixed(2));
        appliedCoupon = { code: c.code, description: c.description };
      }
    }
  }

  const taxableBase = Math.max(0, subtotal - discountAmount);
  const shippingFee = subtotal === 0 ? 0 : taxableBase >= 999 ? 0 : 79;
  const taxAmount = Number((taxableBase * 0.05).toFixed(2));
  const totalAmount = Number((taxableBase + shippingFee + taxAmount).toFixed(2));

  return {
    subtotal: Number(subtotal.toFixed(2)),
    discountAmount,
    shippingFee,
    taxAmount,
    totalAmount,
    appliedCoupon,
  };
}

async function ensureCart(userId: number): Promise<{ id: number; coupon_code: string | null }> {
  const pool = getPool();
  await pool.query('INSERT IGNORE INTO carts (user_id) VALUES (?)', [userId]);
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT id, coupon_code FROM carts WHERE user_id = ? LIMIT 1',
    [userId]
  );
  return rows[0] as { id: number; coupon_code: string | null };
}

export async function getCart(userId: number) {
  const pool = getPool();
  const cart = await ensureCart(userId);

  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT ci.id, ci.product_id, ci.variant_id, ci.quantity,
            p.name AS product_name, p.slug AS product_slug, p.product_code, p.selling_price, p.original_price,
            pv.sku, pv.size, pv.color_name, pv.color_hex, pv.additional_price,
            COALESCE(inv.stock_quantity, 0) AS stock_quantity,
            (SELECT image_url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.is_primary DESC, pi.sort_order ASC LIMIT 1) AS image_url
     FROM cart_items ci
     JOIN products p ON p.id = ci.product_id
     JOIN product_variants pv ON pv.id = ci.variant_id
     LEFT JOIN inventory inv ON inv.variant_id = pv.id
     WHERE ci.cart_id = ?
     ORDER BY ci.id DESC`,
    [cart.id]
  );

  const items = rows.map((r) => {
    const unitPrice = Number(r.selling_price) + Number(r.additional_price || 0);
    return {
      id: r.id,
      productId: r.product_id,
      variantId: r.variant_id,
      productName: r.product_name,
      productSlug: r.product_slug,
      productCode: r.product_code,
      sku: r.sku,
      size: r.size,
      colorName: r.color_name,
      colorHex: r.color_hex,
      unitPrice,
      originalPrice: Number(r.original_price),
      quantity: Number(r.quantity),
      lineTotal: Number((unitPrice * Number(r.quantity)).toFixed(2)),
      stockQuantity: Number(r.stock_quantity),
      imageUrl: r.image_url,
    };
  });

  const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
  const summary = await calculateCartTotals(subtotal, cart.coupon_code);

  return {
    cartId: cart.id,
    items,
    itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
    ...summary,
  };
}

export async function addCartItem(
  userId: number,
  input: { productId: number; variantId: number; quantity: number }
) {
  const pool = getPool();
  const cart = await ensureCart(userId);

  const [varRows] = await pool.query<RowDataPacket[]>(
    `SELECT pv.id, pv.product_id, COALESCE(inv.stock_quantity, 0) AS stock_quantity
     FROM product_variants pv
     LEFT JOIN inventory inv ON inv.variant_id = pv.id
     WHERE pv.id = ? AND pv.product_id = ? AND pv.is_active = 1 LIMIT 1`,
    [input.variantId, input.productId]
  );

  if (varRows.length === 0) {
    throw new AppError('Selected product variant was not found.', 404, 'VARIANT_NOT_FOUND');
  }

  const available = Number(varRows[0].stock_quantity);
  const [existing] = await pool.query<RowDataPacket[]>(
    'SELECT id, quantity FROM cart_items WHERE cart_id = ? AND variant_id = ? LIMIT 1',
    [cart.id, input.variantId]
  );

  const nextQty = (existing[0]?.quantity || 0) + input.quantity;
  if (nextQty > available) {
    throw new AppError(
      available === 0
        ? 'This size and colour is currently out of stock.'
        : `Only ${available} units available in stock.`,
      400,
      'INSUFFICIENT_STOCK'
    );
  }

  if (existing.length > 0) {
    await pool.query('UPDATE cart_items SET quantity = ? WHERE id = ?', [nextQty, existing[0].id]);
  } else {
    await pool.query<ResultSetHeader>(
      'INSERT INTO cart_items (cart_id, product_id, variant_id, quantity) VALUES (?, ?, ?, ?)',
      [cart.id, input.productId, input.variantId, input.quantity]
    );
  }

  return getCart(userId);
}

export async function updateCartItemQuantity(userId: number, itemId: number, quantity: number) {
  const pool = getPool();
  const cart = await ensureCart(userId);

  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT ci.id, COALESCE(inv.stock_quantity, 0) AS stock_quantity
     FROM cart_items ci
     LEFT JOIN inventory inv ON inv.variant_id = ci.variant_id
     WHERE ci.id = ? AND ci.cart_id = ? LIMIT 1`,
    [itemId, cart.id]
  );

  if (rows.length === 0) {
    throw new AppError('Cart item not found.', 404, 'NOT_FOUND');
  }

  if (quantity <= 0) {
    await pool.query('DELETE FROM cart_items WHERE id = ?', [itemId]);
    return getCart(userId);
  }

  const available = Number(rows[0].stock_quantity);
  if (quantity > available) {
    throw new AppError(`Only ${available} units available in stock.`, 400, 'INSUFFICIENT_STOCK');
  }

  await pool.query('UPDATE cart_items SET quantity = ? WHERE id = ?', [quantity, itemId]);
  return getCart(userId);
}

export async function removeCartItem(userId: number, itemId: number) {
  const cart = await ensureCart(userId);
  const [res] = await getPool().query<ResultSetHeader>(
    'DELETE FROM cart_items WHERE id = ? AND cart_id = ?',
    [itemId, cart.id]
  );
  if (res.affectedRows === 0) {
    throw new AppError('Cart item not found.', 404, 'NOT_FOUND');
  }
  return getCart(userId);
}

export async function applyCartCoupon(userId: number, rawCode: string) {
  const pool = getPool();
  const cart = await ensureCart(userId);
  const code = rawCode.trim().toUpperCase();

  if (!code) {
    await pool.query('UPDATE carts SET coupon_code = NULL WHERE id = ?', [cart.id]);
    return getCart(userId);
  }

  const [coupons] = await pool.query<RowDataPacket[]>(
    `SELECT * FROM coupons
     WHERE code = ? AND is_active = 1 AND valid_from <= NOW() AND valid_until >= NOW()
       AND (usage_limit IS NULL OR used_count < usage_limit)
     LIMIT 1`,
    [code]
  );

  if (coupons.length === 0) {
    throw new AppError('Invalid or expired coupon code.', 400, 'INVALID_COUPON');
  }

  const currentCart = await getCart(userId);
  if (currentCart.subtotal < Number(coupons[0].min_order_amount)) {
    throw new AppError(
      `Minimum order amount of Rs. ${coupons[0].min_order_amount} required for ${code}.`,
      400,
      'COUPON_MIN_AMOUNT'
    );
  }

  await pool.query('UPDATE carts SET coupon_code = ? WHERE id = ?', [code, cart.id]);
  return getCart(userId);
}
