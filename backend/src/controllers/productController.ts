import { Request, Response } from 'express';
import * as productService from '../services/productService';
import { AppError, asyncHandler } from '../utils/errors';
import { categorySchema, productInputSchema, reviewSchema } from '../validators/schemas';

export const getCategories = asyncHandler(async (req: Request, res: Response) => {
  const includeInactive = req.query.includeInactive === 'true';
  const categories = await productService.listCategories(includeInactive);
  res.json({ success: true, data: categories });
});

export const createCategory = asyncHandler(async (req: Request, res: Response) => {
  const payload = categorySchema.parse(req.body);
  const category = await productService.createCategory(payload);
  res.status(201).json({ success: true, data: category });
});

export const getProducts = asyncHandler(async (req: Request, res: Response) => {
  const result = await productService.listProducts({
    search: req.query.search as string | undefined,
    category: req.query.category as string | undefined,
    minPrice: req.query.minPrice ? Number(req.query.minPrice) : undefined,
    maxPrice: req.query.maxPrice ? Number(req.query.maxPrice) : undefined,
    size: req.query.size as string | undefined,
    color: req.query.color as string | undefined,
    brand: req.query.brand as string | undefined,
    inStock: req.query.inStock as string | undefined,
    minRating: req.query.minRating ? Number(req.query.minRating) : undefined,
    collection: req.query.collection as string | undefined,
    sort: req.query.sort as string | undefined,
    includeInactive: req.query.includeInactive === 'true',
    page: req.query.page,
    limit: req.query.limit,
  });
  res.json({ success: true, data: result });
});

export const getProductById = asyncHandler(async (req: Request, res: Response) => {
  const product = await productService.getProductDetails(req.params.id);
  res.json({ success: true, data: product });
});

export const createProduct = asyncHandler(async (req: Request, res: Response) => {
  const payload = productInputSchema.parse(req.body);
  const product = await productService.createProduct(payload);
  res.status(201).json({ success: true, data: product });
});

export const updateProduct = asyncHandler(async (req: Request, res: Response) => {
  const payload = productInputSchema.parse(req.body);
  const product = await productService.updateProduct(Number(req.params.id), payload);
  res.json({ success: true, data: product });
});

export const deleteProduct = asyncHandler(async (req: Request, res: Response) => {
  const result = await productService.deleteProduct(Number(req.params.id));
  res.json({ success: true, data: result });
});

export const uploadProductImage = asyncHandler(async (req: Request, res: Response) => {
  if (!req.file) {
    throw new AppError('Please choose an image file to upload.', 400, 'NO_FILE');
  }
  const imageUrl = `/uploads/products/${req.file.filename}`;
  res.status(201).json({ success: true, data: { imageUrl } });
});

export const addReview = asyncHandler(async (req: Request, res: Response) => {
  const payload = reviewSchema.parse(req.body);
  const product = await productService.createProductReview(
    Number(req.params.id),
    req.customer!.id,
    payload
  );
  res.status(201).json({ success: true, data: product });
});
