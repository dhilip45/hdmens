import { ResultSetHeader, RowDataPacket } from 'mysql2';
import { getPool, withTransaction } from '../config/database';
import { AppError } from '../utils/errors';
import { parsePagination, slugify } from '../utils/pagination';

export interface ProductQueryParams {
  search?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  size?: string;
  color?: string;
  brand?: string;
  inStock?: string;
  minRating?: number;
  collection?: string;
  sort?: string;
  includeInactive?: boolean;
  page?: unknown;
  limit?: unknown;
}

export async function listCategories(includeInactive = false) {
  const where = includeInactive ? '' : 'WHERE c.is_active = 1';
  const [rows] = await getPool().query<RowDataPacket[]>(
    `SELECT c.id, c.name, c.slug, c.description, c.image_url, c.display_order, c.is_active,
            COUNT(p.id) AS product_count
     FROM categories c
     LEFT JOIN products p ON p.category_id = c.id AND p.is_active = 1
     ${where}
     GROUP BY c.id
     ORDER BY c.display_order ASC, c.name ASC`
  );
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    slug: r.slug,
    description: r.description,
    imageUrl: r.image_url,
    displayOrder: r.display_order,
    isActive: Boolean(r.is_active),
    productCount: Number(r.product_count),
  }));
}

export async function createCategory(data: {
  name: string;
  slug?: string;
  description?: string | null;
  imageUrl?: string | null;
  displayOrder?: number;
}) {
  const pool = getPool();
  const slug = data.slug ? slugify(data.slug) : slugify(data.name);

  const [dup] = await pool.query<RowDataPacket[]>(
    'SELECT id FROM categories WHERE slug = ? OR name = ? LIMIT 1',
    [slug, data.name]
  );
  if (dup.length > 0) {
    throw new AppError('Category with this name or slug already exists.', 409, 'CATEGORY_EXISTS');
  }

  const [res] = await pool.query<ResultSetHeader>(
    `INSERT INTO categories (name, slug, description, image_url, display_order, is_active)
     VALUES (?, ?, ?, ?, ?, 1)`,
    [data.name, slug, data.description || null, data.imageUrl || null, data.displayOrder ?? 0]
  );

  const [rows] = await pool.query<RowDataPacket[]>('SELECT * FROM categories WHERE id = ?', [res.insertId]);
  const c = rows[0];
  return {
    id: c.id,
    name: c.name,
    slug: c.slug,
    description: c.description,
    imageUrl: c.image_url,
    displayOrder: c.display_order,
    isActive: Boolean(c.is_active),
    productCount: 0,
  };
}

export async function listProducts(query: ProductQueryParams) {
  const pool = getPool();
  const { page, limit, offset } = parsePagination(query as Record<string, unknown>, 12, 60);

  const conditions: string[] = [];
  const params: unknown[] = [];

  if (!query.includeInactive) {
    conditions.push('p.is_active = 1');
  }

  if (query.search) {
    const term = `%${String(query.search).trim()}%`;
    conditions.push('(p.name LIKE ? OR p.product_code LIKE ? OR p.brand LIKE ? OR p.description LIKE ?)');
    params.push(term, term, term, term);
  }

  if (query.category) {
    const cats = String(query.category)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (cats.length > 0) {
      if (cats.every((c) => /^\d+$/.test(c))) {
        conditions.push(`p.category_id IN (${cats.map(() => '?').join(',')})`);
        params.push(...cats.map(Number));
      } else {
        conditions.push(`c.slug IN (${cats.map(() => '?').join(',')})`);
        params.push(...cats);
      }
    }
  }

  if (query.minPrice !== undefined && !Number.isNaN(Number(query.minPrice))) {
    conditions.push('p.selling_price >= ?');
    params.push(Number(query.minPrice));
  }

  if (query.maxPrice !== undefined && !Number.isNaN(Number(query.maxPrice))) {
    conditions.push('p.selling_price <= ?');
    params.push(Number(query.maxPrice));
  }

  if (query.brand) {
    const brands = String(query.brand)
      .split(',')
      .map((b) => b.trim())
      .filter(Boolean);
    if (brands.length > 0) {
      conditions.push(`p.brand IN (${brands.map(() => '?').join(',')})`);
      params.push(...brands);
    }
  }

  if (query.minRating !== undefined && !Number.isNaN(Number(query.minRating))) {
    conditions.push('p.rating_avg >= ?');
    params.push(Number(query.minRating));
  }

  if (query.size) {
    const sizes = String(query.size)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (sizes.length > 0) {
      conditions.push(
        `EXISTS (SELECT 1 FROM product_variants pv WHERE pv.product_id = p.id AND pv.is_active = 1 AND pv.size IN (${sizes
          .map(() => '?')
          .join(',')}))`
      );
      params.push(...sizes);
    }
  }

  if (query.color) {
    const colors = String(query.color)
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean);
    if (colors.length > 0) {
      conditions.push(
        `EXISTS (SELECT 1 FROM product_variants pv WHERE pv.product_id = p.id AND pv.is_active = 1 AND pv.color_name IN (${colors
          .map(() => '?')
          .join(',')}))`
      );
      params.push(...colors);
    }
  }

  if (query.inStock === 'true') {
    conditions.push(
      'EXISTS (SELECT 1 FROM inventory inv WHERE inv.product_id = p.id AND inv.stock_quantity > 0)'
    );
  } else if (query.inStock === 'false') {
    conditions.push(
      'NOT EXISTS (SELECT 1 FROM inventory inv WHERE inv.product_id = p.id AND inv.stock_quantity > 0)'
    );
  }

  const collectionMap: Record<string, string> = {
    new_arrival: 'p.is_new_arrival = 1',
    trending: 'p.is_trending = 1',
    best_seller: 'p.is_best_seller = 1',
    budget_friendly: 'p.is_budget_friendly = 1',
    premium: 'p.is_premium = 1',
    seasonal_offer: 'p.is_seasonal_offer = 1',
    featured: 'p.is_featured = 1',
  };
  if (query.collection && collectionMap[query.collection]) {
    conditions.push(collectionMap[query.collection]);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  let orderBy = 'p.created_at DESC, p.id DESC';
  switch (query.sort) {
    case 'price_asc':
      orderBy = 'p.selling_price ASC, p.id DESC';
      break;
    case 'price_desc':
      orderBy = 'p.selling_price DESC, p.id DESC';
      break;
    case 'rating':
      orderBy = 'p.rating_avg DESC, p.rating_count DESC';
      break;
    case 'discount':
      orderBy = 'p.discount_percentage DESC, p.id DESC';
      break;
    default:
      orderBy = 'p.is_featured DESC, p.id DESC';
  }

  const [countRows] = await pool.query<RowDataPacket[]>(
    `SELECT COUNT(*) AS total
     FROM products p
     JOIN categories c ON c.id = p.category_id
     ${whereClause}`,
    params
  );
  const total = Number(countRows[0].total);

  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT p.*, c.name AS category_name, c.slug AS category_slug
     FROM products p
     JOIN categories c ON c.id = p.category_id
     ${whereClause}
     ORDER BY ${orderBy}
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  if (rows.length === 0) {
    return {
      items: [],
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
      facets: await getProductFacets(),
    };
  }

  const productIds = rows.map((r) => r.id);
  const placeholders = productIds.map(() => '?').join(',');

  const [images] = await pool.query<RowDataPacket[]>(
    `SELECT product_id, image_url, alt_text, is_primary, sort_order
     FROM product_images WHERE product_id IN (${placeholders})
     ORDER BY is_primary DESC, sort_order ASC`,
    productIds
  );

  const [variants] = await pool.query<RowDataPacket[]>(
    `SELECT pv.id, pv.product_id, pv.sku, pv.size, pv.color_name, pv.color_hex, pv.additional_price,
            COALESCE(inv.stock_quantity, 0) AS stock_quantity, COALESCE(inv.low_stock_threshold, 8) AS low_stock_threshold
     FROM product_variants pv
     LEFT JOIN inventory inv ON inv.variant_id = pv.id
     WHERE pv.product_id IN (${placeholders}) AND pv.is_active = 1
     ORDER BY pv.id ASC`,
    productIds
  );

  const imagesByProd = new Map<number, RowDataPacket[]>();
  for (const img of images) {
    const arr = imagesByProd.get(img.product_id) || [];
    arr.push(img);
    imagesByProd.set(img.product_id, arr);
  }

  const variantsByProd = new Map<number, RowDataPacket[]>();
  for (const v of variants) {
    const arr = variantsByProd.get(v.product_id) || [];
    arr.push(v);
    variantsByProd.set(v.product_id, arr);
  }

  const items = rows.map((p) => {
    const prodImgs = imagesByProd.get(p.id) || [];
    const prodVars = variantsByProd.get(p.id) || [];
    const sizes = Array.from(new Set(prodVars.map((v) => v.size)));
    const colorMap = new Map<string, { name: string; hex: string }>();
    let totalStock = 0;
    for (const v of prodVars) {
      if (!colorMap.has(v.color_name)) {
        colorMap.set(v.color_name, { name: v.color_name, hex: v.color_hex });
      }
      totalStock += Number(v.stock_quantity);
    }

    return {
      id: p.id,
      categoryId: p.category_id,
      categoryName: p.category_name,
      categorySlug: p.category_slug,
      productCode: p.product_code,
      name: p.name,
      slug: p.slug,
      brand: p.brand,
      shortDescription: p.short_description,
      materialInfo: p.material_info,
      fitType: p.fit_type,
      originalPrice: Number(p.original_price),
      sellingPrice: Number(p.selling_price),
      discountPercentage: Number(p.discount_percentage),
      ratingAvg: Number(p.rating_avg),
      ratingCount: Number(p.rating_count),
      isNewArrival: Boolean(p.is_new_arrival),
      isTrending: Boolean(p.is_trending),
      isBestSeller: Boolean(p.is_best_seller),
      isBudgetFriendly: Boolean(p.is_budget_friendly),
      isPremium: Boolean(p.is_premium),
      isSeasonalOffer: Boolean(p.is_seasonal_offer),
      isFeatured: Boolean(p.is_featured),
      isActive: Boolean(p.is_active),
      primaryImage: prodImgs[0]?.image_url || '',
      images: prodImgs.map((i) => ({
        imageUrl: i.image_url,
        altText: i.alt_text,
        isPrimary: Boolean(i.is_primary),
      })),
      sizes,
      colors: Array.from(colorMap.values()),
      variants: prodVars.map((v) => ({
        id: v.id,
        sku: v.sku,
        size: v.size,
        colorName: v.color_name,
        colorHex: v.color_hex,
        additionalPrice: Number(v.additional_price),
        stockQuantity: Number(v.stock_quantity),
      })),
      totalStock,
      availabilityStatus:
        totalStock === 0 ? 'Out of Stock' : totalStock <= 10 ? 'Low Stock' : 'In Stock',
    };
  });

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
    facets: await getProductFacets(),
  };
}

async function getProductFacets() {
  const pool = getPool();
  const [brands] = await pool.query<RowDataPacket[]>(
    'SELECT DISTINCT brand FROM products WHERE is_active = 1 ORDER BY brand ASC'
  );
  const [sizes] = await pool.query<RowDataPacket[]>(
    'SELECT DISTINCT size FROM product_variants WHERE is_active = 1 ORDER BY size ASC'
  );
  const [colors] = await pool.query<RowDataPacket[]>(
    'SELECT color_name, MAX(color_hex) AS color_hex FROM product_variants WHERE is_active = 1 GROUP BY color_name ORDER BY color_name ASC'
  );
  return {
    brands: brands.map((b) => b.brand as string),
    sizes: sizes.map((s) => s.size as string),
    colors: colors.map((c) => ({ name: c.color_name as string, hex: c.color_hex as string })),
  };
}

export async function getProductDetails(idOrSlug: string) {
  const pool = getPool();
  const isNumeric = /^\d+$/.test(idOrSlug);
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT p.*, c.name AS category_name, c.slug AS category_slug
     FROM products p
     JOIN categories c ON c.id = p.category_id
     WHERE ${isNumeric ? 'p.id = ?' : 'p.slug = ?'} LIMIT 1`,
    [isNumeric ? Number(idOrSlug) : idOrSlug]
  );

  if (rows.length === 0) {
    throw new AppError('Product not found.', 404, 'PRODUCT_NOT_FOUND');
  }
  const p = rows[0];

  const [images] = await pool.query<RowDataPacket[]>(
    'SELECT id, image_url, alt_text, is_primary, sort_order FROM product_images WHERE product_id = ? ORDER BY is_primary DESC, sort_order ASC',
    [p.id]
  );

  const [variants] = await pool.query<RowDataPacket[]>(
    `SELECT pv.id, pv.sku, pv.size, pv.color_name, pv.color_hex, pv.additional_price, pv.is_active,
            COALESCE(inv.stock_quantity, 0) AS stock_quantity, COALESCE(inv.low_stock_threshold, 8) AS low_stock_threshold
     FROM product_variants pv
     LEFT JOIN inventory inv ON inv.variant_id = pv.id
     WHERE pv.product_id = ? AND pv.is_active = 1
     ORDER BY pv.id ASC`,
    [p.id]
  );

  const [reviews] = await pool.query<RowDataPacket[]>(
    `SELECT pr.id, pr.rating, pr.title, pr.comment, pr.is_verified_purchase, pr.created_at,
            u.full_name AS customer_name
     FROM product_reviews pr
     JOIN users u ON u.id = pr.user_id
     WHERE pr.product_id = ?
     ORDER BY pr.created_at DESC
     LIMIT 30`,
    [p.id]
  );

  const similarResult = await listProducts({
    category: String(p.category_id),
    limit: 5,
  });
  const similarProducts = similarResult.items.filter((item) => item.id !== p.id).slice(0, 4);

  const totalStock = variants.reduce((acc, v) => acc + Number(v.stock_quantity), 0);

  return {
    id: p.id,
    categoryId: p.category_id,
    categoryName: p.category_name,
    categorySlug: p.category_slug,
    productCode: p.product_code,
    name: p.name,
    slug: p.slug,
    brand: p.brand,
    shortDescription: p.short_description,
    description: p.description,
    materialInfo: p.material_info,
    fitType: p.fit_type,
    careInstructions: p.care_instructions,
    originalPrice: Number(p.original_price),
    sellingPrice: Number(p.selling_price),
    discountPercentage: Number(p.discount_percentage),
    ratingAvg: Number(p.rating_avg),
    ratingCount: Number(p.rating_count),
    isNewArrival: Boolean(p.is_new_arrival),
    isTrending: Boolean(p.is_trending),
    isBestSeller: Boolean(p.is_best_seller),
    isBudgetFriendly: Boolean(p.is_budget_friendly),
    isPremium: Boolean(p.is_premium),
    isSeasonalOffer: Boolean(p.is_seasonal_offer),
    isFeatured: Boolean(p.is_featured),
    isActive: Boolean(p.is_active),
    totalStock,
    availabilityStatus: totalStock === 0 ? 'Out of Stock' : totalStock <= 10 ? 'Low Stock' : 'In Stock',
    images: images.map((i) => ({
      id: i.id,
      imageUrl: i.image_url,
      altText: i.alt_text,
      isPrimary: Boolean(i.is_primary),
    })),
    variants: variants.map((v) => ({
      id: v.id,
      sku: v.sku,
      size: v.size,
      colorName: v.color_name,
      colorHex: v.color_hex,
      additionalPrice: Number(v.additional_price),
      stockQuantity: Number(v.stock_quantity),
      lowStockThreshold: Number(v.low_stock_threshold),
    })),
    reviews: reviews.map((r) => ({
      id: r.id,
      rating: r.rating,
      title: r.title,
      comment: r.comment,
      isVerifiedPurchase: Boolean(r.is_verified_purchase),
      customerName: r.customer_name,
      createdAt: r.created_at,
    })),
    similarProducts,
  };
}

export async function createProductReview(
  productId: number,
  userId: number,
  data: { rating: number; title: string; comment: string }
) {
  const pool = getPool();
  const [prod] = await pool.query<RowDataPacket[]>('SELECT id FROM products WHERE id = ? LIMIT 1', [
    productId,
  ]);
  if (prod.length === 0) {
    throw new AppError('Product not found.', 404, 'PRODUCT_NOT_FOUND');
  }

  const [purchased] = await pool.query<RowDataPacket[]>(
    `SELECT oi.id FROM order_items oi
     JOIN orders o ON o.id = oi.order_id
     WHERE o.user_id = ? AND oi.product_id = ? AND o.order_status <> 'Cancelled' LIMIT 1`,
    [userId, productId]
  );

  await pool.query(
    `INSERT INTO product_reviews (product_id, user_id, rating, title, comment, is_verified_purchase)
     VALUES (?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE rating = VALUES(rating), title = VALUES(title), comment = VALUES(comment)`,
    [productId, userId, data.rating, data.title, data.comment, purchased.length > 0 ? 1 : 0]
  );

  const [stats] = await pool.query<RowDataPacket[]>(
    'SELECT AVG(rating) AS avg_rating, COUNT(*) AS cnt FROM product_reviews WHERE product_id = ?',
    [productId]
  );
  await pool.query('UPDATE products SET rating_avg = ?, rating_count = ? WHERE id = ?', [
    Number(stats[0].avg_rating || 4.5).toFixed(2),
    Number(stats[0].cnt || 1),
    productId,
  ]);

  return getProductDetails(String(productId));
}

export async function createProduct(input: {
  categoryId: number;
  productCode: string;
  name: string;
  brand: string;
  shortDescription?: string | null;
  description: string;
  materialInfo?: string | null;
  fitType?: string | null;
  careInstructions?: string | null;
  originalPrice: number;
  sellingPrice: number;
  isNewArrival: boolean;
  isTrending: boolean;
  isBestSeller: boolean;
  isBudgetFriendly: boolean;
  isPremium: boolean;
  isSeasonalOffer: boolean;
  isFeatured: boolean;
  isActive: boolean;
  images?: Array<{ imageUrl: string; altText?: string | null; isPrimary: boolean }>;
  variants: Array<{
    sku: string;
    size: string;
    colorName: string;
    colorHex: string;
    additionalPrice: number;
    stockQuantity: number;
    lowStockThreshold: number;
  }>;
}) {
  return withTransaction(async (conn) => {
    const discountPct =
      input.originalPrice > input.sellingPrice
        ? Number((((input.originalPrice - input.sellingPrice) / input.originalPrice) * 100).toFixed(2))
        : 0;
    const slug = `${slugify(input.name)}-${slugify(input.productCode)}`;

    const [dup] = await conn.query<RowDataPacket[]>(
      'SELECT id FROM products WHERE product_code = ? OR slug = ? LIMIT 1',
      [input.productCode, slug]
    );
    if (dup.length > 0) {
      throw new AppError('Product with this code already exists.', 409, 'PRODUCT_EXISTS');
    }

    const [prodRes] = await conn.query<ResultSetHeader>(
      `INSERT INTO products (
         category_id, product_code, name, slug, brand, short_description, description,
         material_info, fit_type, care_instructions, original_price, selling_price, discount_percentage,
         is_new_arrival, is_trending, is_best_seller, is_budget_friendly, is_premium, is_seasonal_offer, is_featured, is_active
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        input.categoryId,
        input.productCode,
        input.name,
        slug,
        input.brand,
        input.shortDescription || null,
        input.description,
        input.materialInfo || null,
        input.fitType || null,
        input.careInstructions || null,
        input.originalPrice,
        input.sellingPrice,
        discountPct,
        input.isNewArrival ? 1 : 0,
        input.isTrending ? 1 : 0,
        input.isBestSeller ? 1 : 0,
        input.isBudgetFriendly ? 1 : 0,
        input.isPremium ? 1 : 0,
        input.isSeasonalOffer ? 1 : 0,
        input.isFeatured ? 1 : 0,
        input.isActive ? 1 : 0,
      ]
    );

    const productId = prodRes.insertId;
    const images = input.images && input.images.length > 0
      ? input.images
      : [{ imageUrl: 'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=900&q=80', altText: input.name, isPrimary: true }];

    for (let i = 0; i < images.length; i++) {
      await conn.query(
        'INSERT INTO product_images (product_id, image_url, alt_text, is_primary, sort_order) VALUES (?, ?, ?, ?, ?)',
        [productId, images[i].imageUrl, images[i].altText || input.name, images[i].isPrimary || i === 0 ? 1 : 0, i + 1]
      );
    }

    for (const v of input.variants) {
      const [varRes] = await conn.query<ResultSetHeader>(
        `INSERT INTO product_variants (product_id, sku, size, color_name, color_hex, additional_price, is_active)
         VALUES (?, ?, ?, ?, ?, ?, 1)`,
        [productId, v.sku, v.size, v.colorName, v.colorHex, v.additionalPrice]
      );
      await conn.query(
        `INSERT INTO inventory (variant_id, product_id, stock_quantity, reserved_quantity, low_stock_threshold)
         VALUES (?, ?, ?, 0, ?)`,
        [varRes.insertId, productId, v.stockQuantity, v.lowStockThreshold]
      );
    }

    return productId;
  }).then((id) => getProductDetails(String(id)));
}

export async function updateProduct(
  productId: number,
  input: Parameters<typeof createProduct>[0]
) {
  await withTransaction(async (conn) => {
    const [existing] = await conn.query<RowDataPacket[]>('SELECT id FROM products WHERE id = ? LIMIT 1', [
      productId,
    ]);
    if (existing.length === 0) {
      throw new AppError('Product not found.', 404, 'PRODUCT_NOT_FOUND');
    }

    const discountPct =
      input.originalPrice > input.sellingPrice
        ? Number((((input.originalPrice - input.sellingPrice) / input.originalPrice) * 100).toFixed(2))
        : 0;

    await conn.query(
      `UPDATE products SET
         category_id = ?, product_code = ?, name = ?, brand = ?, short_description = ?, description = ?,
         material_info = ?, fit_type = ?, care_instructions = ?, original_price = ?, selling_price = ?, discount_percentage = ?,
         is_new_arrival = ?, is_trending = ?, is_best_seller = ?, is_budget_friendly = ?,
         is_premium = ?, is_seasonal_offer = ?, is_featured = ?, is_active = ?
       WHERE id = ?`,
      [
        input.categoryId,
        input.productCode,
        input.name,
        input.brand,
        input.shortDescription || null,
        input.description,
        input.materialInfo || null,
        input.fitType || null,
        input.careInstructions || null,
        input.originalPrice,
        input.sellingPrice,
        discountPct,
        input.isNewArrival ? 1 : 0,
        input.isTrending ? 1 : 0,
        input.isBestSeller ? 1 : 0,
        input.isBudgetFriendly ? 1 : 0,
        input.isPremium ? 1 : 0,
        input.isSeasonalOffer ? 1 : 0,
        input.isFeatured ? 1 : 0,
        input.isActive ? 1 : 0,
        productId,
      ]
    );

    if (input.images && input.images.length > 0) {
      await conn.query('DELETE FROM product_images WHERE product_id = ?', [productId]);
      for (let i = 0; i < input.images.length; i++) {
        await conn.query(
          'INSERT INTO product_images (product_id, image_url, alt_text, is_primary, sort_order) VALUES (?, ?, ?, ?, ?)',
          [
            productId,
            input.images[i].imageUrl,
            input.images[i].altText || input.name,
            input.images[i].isPrimary || i === 0 ? 1 : 0,
            i + 1,
          ]
        );
      }
    }

    // Upsert variants + inventory cleanly without breaking historical order_items FKs
    for (const v of input.variants) {
      const [varRows] = await conn.query<RowDataPacket[]>(
        'SELECT id FROM product_variants WHERE product_id = ? AND size = ? AND color_name = ? LIMIT 1',
        [productId, v.size, v.colorName]
      );
      if (varRows.length > 0) {
        const variantId = varRows[0].id;
        await conn.query(
          'UPDATE product_variants SET sku = ?, color_hex = ?, additional_price = ?, is_active = 1 WHERE id = ?',
          [v.sku, v.colorHex, v.additionalPrice, variantId]
        );
        await conn.query(
          `INSERT INTO inventory (variant_id, product_id, stock_quantity, reserved_quantity, low_stock_threshold)
           VALUES (?, ?, ?, 0, ?)
           ON DUPLICATE KEY UPDATE stock_quantity = VALUES(stock_quantity), low_stock_threshold = VALUES(low_stock_threshold)`,
          [variantId, productId, v.stockQuantity, v.lowStockThreshold]
        );
      } else {
        const [varRes] = await conn.query<ResultSetHeader>(
          `INSERT INTO product_variants (product_id, sku, size, color_name, color_hex, additional_price, is_active)
           VALUES (?, ?, ?, ?, ?, ?, 1)`,
          [productId, v.sku, v.size, v.colorName, v.colorHex, v.additionalPrice]
        );
        await conn.query(
          `INSERT INTO inventory (variant_id, product_id, stock_quantity, reserved_quantity, low_stock_threshold)
           VALUES (?, ?, ?, 0, ?)`,
          [varRes.insertId, productId, v.stockQuantity, v.lowStockThreshold]
        );
      }
    }
  });

  return getProductDetails(String(productId));
}

export async function deleteProduct(productId: number) {
  const pool = getPool();
  const [ordered] = await pool.query<RowDataPacket[]>(
    'SELECT id FROM order_items WHERE product_id = ? LIMIT 1',
    [productId]
  );

  if (ordered.length > 0) {
    // Preserve order history integrity via soft archive
    await pool.query('UPDATE products SET is_active = 0 WHERE id = ?', [productId]);
    return { message: 'Product archived (has historical orders).' };
  }

  const [res] = await pool.query<ResultSetHeader>('DELETE FROM products WHERE id = ?', [productId]);
  if (res.affectedRows === 0) {
    throw new AppError('Product not found.', 404, 'PRODUCT_NOT_FOUND');
  }
  return { message: 'Product deleted permanently.' };
}
