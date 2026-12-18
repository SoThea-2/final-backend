import mongoose from 'mongoose';
import Category from '../models/Category.js';

const sanitizeCategory = (category) => ({
  id: category._id,
  name: category.name,
  note: category.note ?? '',
  createdAt: category.createdAt,
  updatedAt: category.updatedAt,
});

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const findDuplicateByName = (name, excludeId = null) => {
  const query = {
    name: { $regex: `^${escapeRegex(name)}$`, $options: 'i' },
  };
  if (excludeId) {
    query._id = { $ne: excludeId };
  }
  return Category.findOne(query);
};

export const listCategories = async (req, res, next) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const skip = (page - 1) * limit;

    const filter = search
      ? { name: { $regex: escapeRegex(search), $options: 'i' } }
      : {};

    const [categories, total] = await Promise.all([
      Category.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Category.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      categories: categories.map(sanitizeCategory),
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

export const getCategoryById = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      res.status(400);
      throw new Error('Invalid category ID format');
    }

    const category = await Category.findById(req.params.id);
    if (!category) {
      res.status(404);
      throw new Error('Category not found');
    }

    res.status(200).json({
      success: true,
      category: sanitizeCategory(category),
    });
  } catch (error) {
    next(error);
  }
};

export const createCategory = async (req, res, next) => {
  try {
    const { name, note } = req.body;

    if (typeof name !== 'string' || !name.trim()) {
      res.status(400);
      throw new Error('Category name is required');
    }

    if (note !== undefined && note !== null && typeof note !== 'string') {
      res.status(400);
      throw new Error('Note must be a string');
    }

    const trimmedName = name.trim();
    const exists = await findDuplicateByName(trimmedName);
    if (exists) {
      res.status(429);
      throw new Error('Category with this name already exists');
    }

    const payload = { name: trimmedName };
    if (note !== undefined && note !== null) {
      payload.note = note.trim();
    }

    const category = await Category.create(payload);

    res.status(201).json({
      success: true,
      category: sanitizeCategory(category),
    });
  } catch (error) {
    if (error.code === 11000) {
      res.status(429);
      return next(new Error('Category with this name already exists'));
    }
    next(error);
  }
};

export const updateCategory = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      res.status(400);
      throw new Error('Invalid category ID format');
    }

    const category = await Category.findById(req.params.id);
    if (!category) {
      res.status(404);
      throw new Error('Category not found');
    }

    const { name, note } = req.body;

    if (name !== undefined) {
      if (typeof name !== 'string' || !name.trim()) {
        res.status(400);
        throw new Error('Category name is required');
      }

      const trimmedName = name.trim();
      const conflict = await findDuplicateByName(trimmedName, category._id);
      if (conflict) {
        res.status(429);
        throw new Error('Category with this name already exists');
      }

      category.name = trimmedName;
    }

    if (note !== undefined) {
      if (note === null) {
        category.note = '';
      } else if (typeof note !== 'string') {
        res.status(400);
        throw new Error('Note must be a string');
      } else {
        category.note = note.trim();
      }
    }

    const saved = await category.save();

    res.status(200).json({
      success: true,
      category: sanitizeCategory(saved),
    });
  } catch (error) {
    if (error.code === 11000) {
      res.status(429);
      return next(new Error('Category with this name already exists'));
    }
    next(error);
  }
};

export const deleteCategory = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      res.status(400);
      throw new Error('Invalid category ID format');
    }

    const category = await Category.findById(req.params.id);
    if (!category) {
      res.status(404);
      throw new Error('Category not found');
    }

    await category.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Category deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};
