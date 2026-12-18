import { Router } from 'express';
import {
  listUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
} from '../controllers/userController.js';
import { verifyToken, requireRole } from '../middlewares/authMiddleware.js';

const router = Router();

// All /api/users routes require authentication
router.use(verifyToken);

router.get('/', requireRole('admin'), listUsers);
router.get('/:id', requireRole('admin'), getUserById);
router.post('/', requireRole('admin', 'manager'), createUser); // controller enforces manager->cashier-only, blocks cashier
router.put('/:id', requireRole('admin'), updateUser);
router.delete('/:id', requireRole('admin'), deleteUser);

export default router;
