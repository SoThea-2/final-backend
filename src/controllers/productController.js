import mongoose from 'mongoose';
import Category from '../models/Category.js';
import Product from '../models/Product.js';

const SORT_MAP = {
  newest: { createdAt: -1 },
  '-createdAt': { createdAt: -1 },
  oldest: { createdAt: 1 },
  createdAt: { createdAt: 1 },
  name: { name: 1 },
  name_asc: { name: 1 },
  '-name': { name: -1 },
  name_desc: { name: -1 },
  sellPrice: { sellPrice: 1 },
  price_asc: { sellPrice: 1 },
  '-sellPrice': { sellPrice: -1 },
  price_desc: { sellPrice: -1 },
  stockQty: { stockQty: 1 },
  stock_asc: { stockQty: 1 },
  '-stockQty': { stockQty: -1 },
  stock_desc: { stockQty: -1 },
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const sanitizeCategoryRef = (cat) => {
  if (cat && typeof cat === 'object' && cat.name !== undefined) {
    return { id: cat._id, name: cat.name };
  }
  return cat;
};

const sanitizeProduct = (product) => ({
  id: product._id,
  name: product.name,
  category: sanitizeCategoryRef(product.category),
  costPrice: product.costPrice,
  sellPrice: product.sellPrice,
  stockQty: product.stockQty,
  lowStockThreshold: product.lowStockThreshold,
  isLowStock: product.stockQty <= product.lowStockThreshold,
  imageUrl: product.imageUrl ?? '',
  isActive: product.isActive,
  createdAt: product.createdAt,
  updatedAt: product.updatedAt,
});

const parseNonNegativeInt = (value, fieldName, res) => {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
    res.status(400);
    throw new Error(`${fieldName} must be an integer >= 0`);
  }
  return value;
};

const ensureValidCategory = async (categoryId, res) => {
  if (!categoryId || !mongoose.Types.ObjectId.isValid(categoryId)) {
    res.status(400);
    throw new Error('Invalid category ID format');
  }
  const category = await Category.findById(categoryId);
  if (!category) {
    res.status(404);
    throw new Error('Category not found');
  }
  return categoryId;
};

const findProductOrThrow = async (id, res, { populate = false } = {}) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(400);
    throw new Error('Invalid product ID format');
  }

  const query = Product.findById(id);
  const product = populate ? await query.populate('category', 'name') : await query;

  if (!product) {
    res.status(404);
    throw new Error('Product not found');
  }

  return product;
};

export const listProducts = async (req, res, next) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const includeInactive =
      req.query.inActive === 'true' ||
      req.query.includeInactive === 'true' ||
      req.query.inactive === 'true';
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const skip = (page - 1) * limit;
    const sortOption = SORT_MAP[req.query.sort] || { createdAt: -1 };

    const filter = {};

    if (!includeInactive) {
      filter.isActive = true;
    }

    if (search) {
      filter.name = { $regex: escapeRegex(search), $options: 'i' };
    }

    if (category) {
      if (!mongoose.Types.ObjectId.isValid(category)) {
        res.status(400);
        throw new Error('Invalid category ID format');
      }
      filter.category = category;
    }

    if (req.query.lowStock === 'true') {
      filter.$expr = { $lte: ['$stockQty', '$lowStockThreshold'] };
    } else if (req.query.lowStock === 'false') {
      filter.$expr = { $gt: ['$stockQty', '$lowStockThreshold'] };
    }

    const [products, total] = await Promise.all([
      Product.find(filter).populate('category', 'name').sort(sortOption).skip(skip).limit(limit),
      Product.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      products: products.map(sanitizeProduct),
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getProductById = async (req, res, next) => {
  try {
    const product = await findProductOrThrow(req.params.id, res, { populate: true });

    res.status(200).json({
      success: true,
      product: sanitizeProduct(product),
    });
  } catch (error) {
    next(error);
  }
};

export const createProduct = async (req, res, next) => {
  try {
    const { name, category, costPrice, sellPrice, stockQty, imageUrl, isActive } = req.body;
    const rawThreshold = req.body.lowStockThreshold ?? req.body.LowStockThreshold;

    if (typeof name !== 'string' || !name.trim()) {
      res.status(400);
      throw new Error('Product name is required');
    }

    await ensureValidCategory(category, res);

    const payload = {
      name: name.trim(),
      category,
      costPrice: parseNonNegativeInt(costPrice, 'costPrice', res),
      sellPrice: parseNonNegativeInt(sellPrice, 'sellPrice', res),
      stockQty: stockQty !== undefined ? parseNonNegativeInt(stockQty, 'stockQty', res) : 0,
      lowStockThreshold:
        rawThreshold !== undefined ? parseNonNegativeInt(rawThreshold, 'lowStockThreshold', res) : 0,
    };

    if (imageUrl !== undefined && imageUrl !== null) {
      if (typeof imageUrl !== 'string') {
        res.status(400);
        throw new Error('imageUrl must be a string');
      }
      payload.imageUrl = imageUrl.trim();
    }

    if (isActive !== undefined) {
      if (typeof isActive !== 'boolean') {
        res.status(400);
        throw new Error('isActive must be a boolean');
      }
      payload.isActive = isActive;
    }

    const product = await Product.create(payload);

    res.status(201).json({
      success: true,
      product: sanitizeProduct(product),
    });
  } catch (error) {
    next(error);
  }
};

export const updateProduct = async (req, res, next) => {
  try {
    const product = await findProductOrThrow(req.params.id, res);
    const { name, category, costPrice, sellPrice, stockQty, imageUrl, isActive } = req.body;
    const rawThreshold = req.body.lowStockThreshold ?? req.body.LowStockThreshold;

    if (name !== undefined) {
      if (typeof name !== 'string' || !name.trim()) {
        res.status(400);
        throw new Error('Product name is required');
      }
      product.name = name.trim();
    }

    if (category !== undefined) {
      await ensureValidCategory(category, res);
      product.category = category;
    }

    if (costPrice !== undefined) {
      product.costPrice = parseNonNegativeInt(costPrice, 'costPrice', res);
    }

    if (sellPrice !== undefined) {
      product.sellPrice = parseNonNegativeInt(sellPrice, 'sellPrice', res);
    }

    if (stockQty !== undefined) {
      product.stockQty = parseNonNegativeInt(stockQty, 'stockQty', res);
    }

    if (rawThreshold !== undefined) {
      product.lowStockThreshold = parseNonNegativeInt(rawThreshold, 'lowStockThreshold', res);
    }

    if (imageUrl !== undefined) {
      if (imageUrl === null) {
        product.imageUrl = '';
      } else if (typeof imageUrl !== 'string') {
        res.status(400);
        throw new Error('imageUrl must be a string');
      } else {
        product.imageUrl = imageUrl.trim();
      }
    }

    if (isActive !== undefined) {
      if (typeof isActive !== 'boolean') {
        res.status(400);
        throw new Error('isActive must be a boolean');
      }
      product.isActive = isActive;
    }

    const saved = await product.save();

    res.status(200).json({
      success: true,
      product: sanitizeProduct(saved),
    });
  } catch (error) {
    next(error);
  }
};

export const deleteProduct = async (req, res, next) => {
  try {
    const product = await findProductOrThrow(req.params.id, res);
    product.isActive = false;
    const saved = await product.save();

    res.status(200).json({
      success: true,
      message: 'Product deactivated successfully',
      product: sanitizeProduct(saved),
    });
  } catch (error) {
    next(error);
  }
};

export const uploadProductImageHandler = (req, res) => {
  res.status(201).json({
    success: true,
    imageUrl: `/upload/product/${req.file.filename}`,
  });
};
