import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { optionalAuth, requireAuth } from '../middleware/auth.middleware.js';
import { asyncRoute } from '../utils/http.js';
import {
  confirmAvailability,
  createProperty,
  getProperties,
  getProperty,
  getSummary,
  removeProperty,
  updateProperty,
} from '../controllers/property.controller.js';

const router = Router();

const listingAccountLimiter = rateLimit({
  windowMs: 24 * 60 * 60 * 1000,
  limit: 12,
  keyGenerator: (req) => req.user?._id?.toString() || 'anonymous',
  validate: { keyGeneratorIpFallback: false },
  message: { error: 'Listing rate limit reached for this account today. Please try again tomorrow.' },
  standardHeaders: 'draft-8',
  legacyHeaders: false,
});

router.get('/', asyncRoute(getProperties));
router.get('/meta/summary', asyncRoute(getSummary));
router.get('/:id', optionalAuth, asyncRoute(getProperty));
router.post('/', requireAuth, listingAccountLimiter, asyncRoute(createProperty));
router.patch('/:id', requireAuth, asyncRoute(updateProperty));
router.post('/:id/confirm-availability', requireAuth, asyncRoute(confirmAvailability));
router.delete('/:id', requireAuth, asyncRoute(removeProperty));

export default router;
