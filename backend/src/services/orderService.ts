import { ResultSetHeader, RowDataPacket } from 'mysql2';
import { getPool, withTransaction } from '../config/database';
import { AppError } from '../utils/errors';

export async function createOrder(
  userId: number,
  input: {
    addressId?: number;
    shippingAddress?: {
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
    };
    paymentMethod: 'COD' | 'ONLINE';
    couponCode?: string | null;
    notes?: string | null;
    directItems?: Array<{ productId: number; variantId: number; quantity: number }>;
  }
) {
  const orderId = await withTransaction(async (conn) => {
    // 1. Resolve shipping address
    let resolvedAddressId: number | null = input.addressId || null;
    let shipping = {
      fullName: '',
      phone: '',
      addressLine1: '',
      addressLine2: null as string | null,
      city: '',
      state: '',
      postalCode: '',
      country: 'India',
    };

    if (input.addressId) {
      const [addrRows] = await conn.query<RowDataPacket[]>(
        'SELECT * FROM customer_addresses WHERE id = ? AND user_id = ? LIMIT 1',
        [input.addressId, userId]
      );
      if (addrRows.length === 0) {
        throw new AppError('Selected delivery address was not found.', 404, 'ADDRESS_NOT_FOUND');
      }
      const a = addrRows[0];
      shipping = {
        fullName: a.full_name,
        phone: a.phone,
        addressLine1: a.address_line1,
        addressLine2: a.address_line2,
        city: a.city,
        state: a.state,
        postalCode: a.postal_code,
        country: a.country,
      };
    } else if (input.shippingAddress) {
      const s = input.shippingAddress;
      if (s.isDefault) {
        await conn.query('UPDATE customer_addresses SET is_default = 0 WHERE user_id = ?', [userId]);
      }
      const [addrRes] = await conn.query<ResultSetHeader>(
        `INSERT INTO customer_addresses
         (user_id, full_name, phone, address_line1, address_line2, city, state, postal_code, country, address_type, is_default)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          userId,
          s.fullName,
          s.phone,
          s.addressLine1,
          s.addressLine2 || null,
          s.city,
          s.state,
          s.postalCode,
          s.country || 'India',
          s.addressType,
          s.isDefault ? 1 : 0,
        ]
      );
      resolvedAddressId = addrRes.insertId;
      shipping = {
        fullName: s.fullName,
        phone: s.phone,
        addressLine1: s.addressLine1,
        addressLine2: s.addressLine2 || null,
        city: s.city,
        state: s.state,
        postalCode: s.postalCode,
        country: s.country || 'India',
      };
    } else {
      throw new AppError('A delivery address is required to place an order.', 400, 'ADDRESS_REQUIRED');
    }

    // 2. Gather items (either Buy Now directItems or persistent cart_items)
    const isDirect = Boolean(input.directItems && input.directItems.length > 0);
    let requestedItems: Array<{ productId: number; variantId: number; quantity: number }> = [];
    let cartId: number | null = null;
    let cartCoupon: string | null = null;

    if (isDirect && input.directItems) {
      requestedItems = input.directItems;
    } else {
      const [cartRows] = await conn.query<RowDataPacket[]>(
        'SELECT id, coupon_code FROM carts WHERE user_id = ? LIMIT 1',
        [userId]
      );
      if (cartRows.length > 0) {
        cartId = cartRows[0].id;
        cartCoupon = cartRows[0].coupon_code;
        const [ciRows] = await conn.query<RowDataPacket[]>(
          'SELECT product_id, variant_id, quantity FROM cart_items WHERE cart_id = ?',
          [cartId]
        );
        requestedItems = ciRows.map((r) => ({
          productId: r.product_id,
          variantId: r.variant_id,
          quantity: Number(r.quantity),
        }));
      }
    }

    if (requestedItems.length === 0) {
      throw new AppError('Your shopping cart is empty.', 400, 'EMPTY_CART');
    }

    // 3. Lock inventory rows & compute line totals
    let subtotal = 0;
    const preparedItems: Array<{
      productId: number;
      variantId: number;
      productName: string;
      productCode: string;
      sku: string;
      size: string;
      colorName: string;
      unitPrice: number;
      quantity: number;
      totalPrice: number;
    }> = [];

    for (const reqItem of requestedItems) {
      const [rows] = await conn.query<RowDataPacket[]>(
        `SELECT pv.id AS variant_id, pv.product_id, pv.sku, pv.size, pv.color_name, pv.additional_price,
                p.name AS product_name, p.product_code, p.selling_price, p.is_active,
                inv.id AS inventory_id, COALESCE(inv.stock_quantity, 0) AS stock_quantity
         FROM product_variants pv
         JOIN products p ON p.id = pv.product_id
         JOIN inventory inv ON inv.variant_id = pv.id
         WHERE pv.id = ? AND pv.product_id = ?
         FOR UPDATE`,
        [reqItem.variantId, reqItem.productId]
      );

      if (rows.length === 0 || !rows[0].is_active) {
        throw new AppError('One of the items in your order is no longer available.', 400, 'PRODUCT_UNAVAILABLE');
      }

      const row = rows[0];
      const available = Number(row.stock_quantity);
      if (available < reqItem.quantity) {
        throw new AppError(
          `Insufficient stock for ${row.product_name} (${row.size}, ${row.color_name}). Available: ${available}.`,
          400,
          'INSUFFICIENT_STOCK'
        );
      }

      await conn.query('UPDATE inventory SET stock_quantity = stock_quantity - ? WHERE id = ?', [
        reqItem.quantity,
        row.inventory_id,
      ]);

      const unitPrice = Number(row.selling_price) + Number(row.additional_price || 0);
      const totalPrice = Number((unitPrice * reqItem.quantity).toFixed(2));
      subtotal += totalPrice;

      preparedItems.push({
        productId: row.product_id,
        variantId: row.variant_id,
        productName: row.product_name,
        productCode: row.product_code,
        sku: row.sku,
        size: row.size,
        colorName: row.color_name,
        unitPrice,
        quantity: reqItem.quantity,
        totalPrice,
      });
    }

    // 4. Coupon validation
    const effectiveCouponCode = (input.couponCode ?? cartCoupon ?? '').trim().toUpperCase() || null;
    let discountAmount = 0;
    let appliedCouponCode: string | null = null;

    if (effectiveCouponCode) {
      const [coupons] = await conn.query<RowDataPacket[]>(
        `SELECT * FROM coupons
         WHERE code = ? AND is_active = 1 AND valid_from <= NOW() AND valid_until >= NOW()
           AND (usage_limit IS NULL OR used_count < usage_limit)
         FOR UPDATE`,
        [effectiveCouponCode]
      );
      if (coupons.length > 0 && subtotal >= Number(coupons[0].min_order_amount)) {
        const c = coupons[0];
        if (c.discount_type === 'percentage') {
          discountAmount = (subtotal * Number(c.discount_value)) / 100;
          if (c.max_discount_amount) {
            discountAmount = Math.min(discountAmount, Number(c.max_discount_amount));
          }
        } else {
          discountAmount = Math.min(subtotal, Number(c.discount_value));
        }
        discountAmount = Number(discountAmount.toFixed(2));
        appliedCouponCode = c.code;
        await conn.query('UPDATE coupons SET used_count = used_count + 1 WHERE id = ?', [c.id]);
      }
    }

    const taxableBase = Math.max(0, subtotal - discountAmount);
    const shippingFee = taxableBase >= 999 ? 0 : 79;
    const taxAmount = Number((taxableBase * 0.05).toFixed(2));
    const totalAmount = Number((taxableBase + shippingFee + taxAmount).toFixed(2));
    const orderNumber = `HD-${new Date().getFullYear()}-${Date.now().toString().slice(-6)}`;

    // 5. Create order
    const [orderRes] = await conn.query<ResultSetHeader>(
      `INSERT INTO orders (
         order_number, user_id, address_id, shipping_name, shipping_phone,
         shipping_address_line1, shipping_address_line2, shipping_city, shipping_state, shipping_postal_code,
         shipping_country, subtotal, discount_amount, shipping_fee, tax_amount, total_amount,
         coupon_code, order_status, payment_method, payment_status, notes
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', ?, 'Pending', ?)`,
      [
        orderNumber,
        userId,
        resolvedAddressId,
        shipping.fullName,
        shipping.phone,
        shipping.addressLine1,
        shipping.addressLine2,
        shipping.city,
        shipping.state,
        shipping.postalCode,
        shipping.country,
        Number(subtotal.toFixed(2)),
        discountAmount,
        shippingFee,
        taxAmount,
        totalAmount,
        appliedCouponCode,
        input.paymentMethod,
        input.notes || null,
      ]
    );

    const createdOrderId = orderRes.insertId;

    for (const item of preparedItems) {
      await conn.query(
        `INSERT INTO order_items
         (order_id, product_id, variant_id, product_name, product_code, sku, size, color_name, unit_price, quantity, total_price)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          createdOrderId,
          item.productId,
          item.variantId,
          item.productName,
          item.productCode,
          item.sku,
          item.size,
          item.colorName,
          item.unitPrice,
          item.quantity,
          item.totalPrice,
        ]
      );
    }

    await conn.query(
      `INSERT INTO payments (order_id, user_id, payment_method, gateway_name, transaction_reference, amount, currency, status)
       VALUES (?, ?, ?, ?, ?, ?, 'INR', 'Pending')`,
      [
        createdOrderId,
        userId,
        input.paymentMethod,
        input.paymentMethod === 'COD' ? 'cash_on_delivery' : 'online_gateway_pending',
        `TXN-${orderNumber}`,
        totalAmount,
      ]
    );

    if (!isDirect && cartId) {
      await conn.query('DELETE FROM cart_items WHERE cart_id = ?', [cartId]);
      await conn.query('UPDATE carts SET coupon_code = NULL WHERE id = ?', [cartId]);
    }

    return createdOrderId;
  });

  return getOrderDetails(orderId, userId);
}

export async function listCustomerOrders(userId: number) {
  const pool = getPool();
  const [orders] = await pool.query<RowDataPacket[]>(
    `SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC`,
    [userId]
  );

  if (orders.length === 0) return [];

  const orderIds = orders.map((o) => o.id);
  const [items] = await pool.query<RowDataPacket[]>(
    `SELECT oi.*,
            (SELECT image_url FROM product_images pi WHERE pi.product_id = oi.product_id ORDER BY pi.is_primary DESC, pi.sort_order ASC LIMIT 1) AS image_url
     FROM order_items oi
     WHERE oi.order_id IN (${orderIds.map(() => '?').join(',')})`,
    orderIds
  );

  const itemsByOrder = new Map<number, RowDataPacket[]>();
  for (const it of items) {
    const arr = itemsByOrder.get(it.order_id) || [];
    arr.push(it);
    itemsByOrder.set(it.order_id, arr);
  }

  return orders.map((o) => formatOrder(o, itemsByOrder.get(o.id) || []));
}

export async function getOrderDetails(orderId: number, userId?: number) {
  const pool = getPool();
  const sql = userId
    ? 'SELECT * FROM orders WHERE id = ? AND user_id = ? LIMIT 1'
    : 'SELECT * FROM orders WHERE id = ? LIMIT 1';
  const params = userId ? [orderId, userId] : [orderId];

  const [orders] = await pool.query<RowDataPacket[]>(sql, params);
  if (orders.length === 0) {
    throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');
  }

  const [items] = await pool.query<RowDataPacket[]>(
    `SELECT oi.*,
            (SELECT image_url FROM product_images pi WHERE pi.product_id = oi.product_id ORDER BY pi.is_primary DESC, pi.sort_order ASC LIMIT 1) AS image_url
     FROM order_items oi WHERE oi.order_id = ?`,
    [orderId]
  );

  const [payments] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM payments WHERE order_id = ? LIMIT 1',
    [orderId]
  );

  return {
    ...formatOrder(orders[0], items),
    payment: payments[0]
      ? {
          method: payments[0].payment_method,
          gatewayName: payments[0].gateway_name,
          transactionReference: payments[0].transaction_reference,
          status: payments[0].status,
          paidAt: payments[0].paid_at,
        }
      : null,
  };
}

function formatOrder(o: RowDataPacket, items: RowDataPacket[]) {
  return {
    id: o.id,
    orderNumber: o.order_number,
    userId: o.user_id,
    shippingName: o.shipping_name,
    shippingPhone: o.shipping_phone,
    shippingAddressLine1: o.shipping_address_line1,
    shippingAddressLine2: o.shipping_address_line2,
    shippingCity: o.shipping_city,
    shippingState: o.shipping_state,
    shippingPostalCode: o.shipping_postal_code,
    shippingCountry: o.shipping_country,
    subtotal: Number(o.subtotal),
    discountAmount: Number(o.discount_amount),
    shippingFee: Number(o.shipping_fee),
    taxAmount: Number(o.tax_amount),
    totalAmount: Number(o.total_amount),
    couponCode: o.coupon_code,
    orderStatus: o.order_status,
    paymentMethod: o.payment_method,
    paymentStatus: o.payment_status,
    notes: o.notes,
    createdAt: o.created_at,
    updatedAt: o.updated_at,
    items: items.map((it) => ({
      id: it.id,
      productId: it.product_id,
      variantId: it.variant_id,
      productName: it.product_name,
      productCode: it.product_code,
      sku: it.sku,
      size: it.size,
      colorName: it.color_name,
      unitPrice: Number(it.unit_price),
      quantity: Number(it.quantity),
      totalPrice: Number(it.total_price),
      imageUrl: it.image_url,
    })),
  };
}
