import { Router } from 'express';
import {
  listSuppliers,
  getSupplierById,
  createSupplier,
  updateSupplier,
  deleteSupplier,
} from '../controllers/supplierController.js';
import { verifyToken, requireRole } from '../middlewares/authMiddleware.js';

const router = Router();

// All /api/suppliers routes require authentication
router.use(verifyToken);

router.get('/', listSuppliers);
router.get('/:id', getSupplierById);
router.post('/', requireRole('admin', 'cashier'), createSupplier);
router.put('/:id', requireRole('admin', 'cashier'), updateSupplier);
router.delete('/:id', requireRole('admin'), deleteSupplier);

export default router;
