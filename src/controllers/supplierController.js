import mongoose from 'mongoose';
import Supplier from '../models/Supplier.js';

const OPTIONAL_STRING_FIELDS = ['business', 'phone', 'address', 'note'];

const sanitizeSupplier = (supplier) => ({
  id: supplier._id,
  name: supplier.name,
  business: supplier.business ?? '',
  phone: supplier.phone ?? '',
  address: supplier.address ?? '',
  note: supplier.note ?? '',
  createdAt: supplier.createdAt,
  updatedAt: supplier.updatedAt,
});

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const findSupplierOrThrow = async (id, res) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(400);
    throw new Error('Invalid supplier ID format');
  }

  const supplier = await Supplier.findById(id);
  if (!supplier) {
    res.status(404);
    throw new Error('Supplier not found');
  }

  return supplier;
};

const extractOptionalFields = (body, res, { allowNullReset = false } = {}) => {
  const updates = {};

  for (const field of OPTIONAL_STRING_FIELDS) {
    const value = body[field];
    if (value === undefined) continue;

    if (value === null) {
      if (allowNullReset) updates[field] = '';
      continue;
    }

    if (typeof value !== 'string') {
      res.status(400);
      throw new Error(`${field} must be a string`);
    }

    updates[field] = value.trim();
  }

  return updates;
};

export const listSuppliers = async (req, res, next) => {
  try {
    // Support `serach` fallback alongside `search` for query tolerance
    const rawSearch = typeof req.query.search === 'string' ? req.query.search : req.query.serach;
    const search = typeof rawSearch === 'string' ? rawSearch.trim() : '';
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const skip = (page - 1) * limit;

    const filter = search
      ? {
          $or: [
            { business: { $regex: escapeRegex(search), $options: 'i' } },
            { name: { $regex: escapeRegex(search), $options: 'i' } },
          ],
        }
      : {};

    const [suppliers, total] = await Promise.all([
      Supplier.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Supplier.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      suppliers: suppliers.map(sanitizeSupplier),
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

export const getSupplierById = async (req, res, next) => {
  try {
    const supplier = await findSupplierOrThrow(req.params.id, res);

    res.status(200).json({
      success: true,
      supplier: sanitizeSupplier(supplier),
    });
  } catch (error) {
    next(error);
  }
};

export const createSupplier = async (req, res, next) => {
  try {
    const { name } = req.body;

    if (typeof name !== 'string' || !name.trim()) {
      res.status(400);
      throw new Error('Supplier name is required');
    }

    const payload = {
      name: name.trim(),
      ...extractOptionalFields(req.body, res),
    };

    const supplier = await Supplier.create(payload);

    res.status(201).json({
      success: true,
      supplier: sanitizeSupplier(supplier),
    });
  } catch (error) {
    next(error);
  }
};

export const updateSupplier = async (req, res, next) => {
  try {
    const supplier = await findSupplierOrThrow(req.params.id, res);
    const { name } = req.body;

    if (name !== undefined) {
      if (typeof name !== 'string' || !name.trim()) {
        res.status(400);
        throw new Error('Supplier name is required');
      }
      supplier.name = name.trim();
    }

    const optionalUpdates = extractOptionalFields(req.body, res, { allowNullReset: true });
    Object.assign(supplier, optionalUpdates);

    const saved = await supplier.save();

    res.status(200).json({
      success: true,
      supplier: sanitizeSupplier(saved),
    });
  } catch (error) {
    next(error);
  }
};

export const deleteSupplier = async (req, res, next) => {
  try {
    const supplier = await findSupplierOrThrow(req.params.id, res);

    await supplier.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Supplier deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};
