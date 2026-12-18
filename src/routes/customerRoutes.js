import { Router } from 'express';
import {
  listCustomers,
  getCustomerById,
  createCustomer,
  updateCustomer,
  deleteCustomer,
} from '../controllers/customerController.js';
import { verifyToken, requireRole } from '../middlewares/authMiddleware.js';

const router = Router();

// All /api/customers routes require authentication
router.use(verifyToken);

router.get('/', listCustomers);
router.get('/:id', getCustomerById);
router.post('/', requireRole('admin', 'cashier'), createCustomer);
router.put('/:id', requireRole('admin', 'cashier'), updateCustomer);
router.delete('/:id', requireRole('admin'), deleteCustomer);

export default router;
