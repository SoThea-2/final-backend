import { Router } from 'express';
import {
  listProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  uploadProductImageHandler,
} from '../controllers/productController.js';
import { verifyToken, requireRole } from '../middlewares/authMiddleware.js';
import { uploadProductImage } from '../middlewares/uploadMiddleware.js';

const router = Router();

// All /api/products routes require authentication
router.use(verifyToken);

router.post('/upload', requireRole('admin'), uploadProductImage, uploadProductImageHandler);
router.get('/', listProducts);
router.get('/:id', getProductById);
router.post('/', requireRole('admin', 'manager'), createProduct);
router.put('/:id', requireRole('admin', 'manager'), updateProduct);
router.delete('/:id', requireRole('admin', 'manager'), deleteProduct);

export default router;
