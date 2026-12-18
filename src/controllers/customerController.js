import mongoose from 'mongoose';
import Customer from '../models/Customer.js';

const sanitizeCustomer = (customer) => ({
  id: customer._id,
  name: customer.name,
  phone: customer.phone ?? '',
  email: customer.email ?? '',
  address: customer.address ?? '',
  note: customer.note ?? '',
  createdAt: customer.createdAt,
  updatedAt: customer.updatedAt,
});

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const OPTIONAL_STRING_FIELDS = ['phone', 'email', 'address', 'note'];

export const listCustomers = async (req, res, next) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const skip = (page - 1) * limit;

    const filter = search
      ? {
          $or: [
            { name: { $regex: escapeRegex(search), $options: 'i' } },
            { phone: { $regex: escapeRegex(search), $options: 'i' } },
          ],
        }
      : {};

    const [customers, total] = await Promise.all([
      Customer.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Customer.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      customers: customers.map(sanitizeCustomer),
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

export const getCustomerById = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      res.status(400);
      throw new Error('Invalid customer ID format');
    }

    const customer = await Customer.findById(req.params.id);
    if (!customer) {
      res.status(404);
      throw new Error('Customer not found');
    }

    res.status(200).json({
      success: true,
      customer: sanitizeCustomer(customer),
    });
  } catch (error) {
    next(error);
  }
};

export const createCustomer = async (req, res, next) => {
  try {
    const { name } = req.body;

    if (typeof name !== 'string' || !name.trim()) {
      res.status(400);
      throw new Error('Customer name is required');
    }

    const payload = { name: name.trim() };

    for (const field of OPTIONAL_STRING_FIELDS) {
      const value = req.body[field];
      if (value !== undefined && value !== null) {
        if (typeof value !== 'string') {
          res.status(400);
          throw new Error(`${field} must be a string`);
        }
        payload[field] = value.trim();
      }
    }

    const customer = await Customer.create(payload);

    res.status(201).json({
      success: true,
      customer: sanitizeCustomer(customer),
    });
  } catch (error) {
    next(error);
  }
};

export const updateCustomer = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      res.status(400);
      throw new Error('Invalid customer ID format');
    }

    const customer = await Customer.findById(req.params.id);
    if (!customer) {
      res.status(404);
      throw new Error('Customer not found');
    }

    const { name } = req.body;

    if (name !== undefined) {
      if (typeof name !== 'string' || !name.trim()) {
        res.status(400);
        throw new Error('Customer name is required');
      }
      customer.name = name.trim();
    }

    for (const field of OPTIONAL_STRING_FIELDS) {
      const value = req.body[field];
      if (value !== undefined) {
        if (value === null) {
          customer[field] = '';
        } else if (typeof value !== 'string') {
          res.status(400);
          throw new Error(`${field} must be a string`);
        } else {
          customer[field] = value.trim();
        }
      }
    }

    const saved = await customer.save();

    res.status(200).json({
      success: true,
      customer: sanitizeCustomer(saved),
    });
  } catch (error) {
    next(error);
  }
};

export const deleteCustomer = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      res.status(400);
      throw new Error('Invalid customer ID format');
    }

    const customer = await Customer.findById(req.params.id);
    if (!customer) {
      res.status(404);
      throw new Error('Customer not found');
    }

    await customer.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Customer deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};
