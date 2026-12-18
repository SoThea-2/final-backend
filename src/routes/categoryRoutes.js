import { Router } from 'express';
import {
  listCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
} from '../controllers/categoryController.js';
import { verifyToken, requireRole } from '../middlewares/authMiddleware.js';

const router = Router();

// All /api/categories routes require authentication
router.use(verifyToken);

router.get('/', listCategories);
router.get('/:id', getCategoryById);
router.post('/', requireRole('admin'), createCategory);
router.put('/:id', requireRole('admin'), updateCategory);
router.delete('/:id', requireRole('admin'), deleteCategory);

export default router;
