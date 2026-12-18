import { Router } from 'express';
import { signup, signin, signout } from '../controllers/authController.js';
import { verifyToken } from '../middlewares/authMiddleware.js';

const router = Router();

router.post('/signup', signup);
router.post('/signin', signin);
router.get('/signout', verifyToken, signout);

export default router;
