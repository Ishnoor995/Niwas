import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { getCurrentUser, demoLogin, login, register } from '../controllers/auth.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';

const router = Router();
const syncLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5000,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 500,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
});

router.post('/login', authLimiter, login);
router.post('/register', authLimiter, register);
router.post('/demo-login', demoLogin);
router.get('/me', syncLimiter, requireAuth, getCurrentUser);

export default router;
