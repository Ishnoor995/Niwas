import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { optionalAuth, requireAuth } from '../middleware/auth.middleware.js';
import { asyncRoute } from '../utils/http.js';
import {
  bookPhysicalVisit,
  getAvailableVisitSlots,
  submitInquiry,
  submitReport,
} from '../controllers/lead.controller.js';

const router = Router();

const leadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 40,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
});

router.post('/:id/contact', leadLimiter, optionalAuth, asyncRoute(submitInquiry));
router.get('/:id/visits/slots', asyncRoute(getAvailableVisitSlots));
router.post('/:id/visits', leadLimiter, optionalAuth, asyncRoute(bookPhysicalVisit));
router.post('/:id/reports', requireAuth, leadLimiter, asyncRoute(submitReport));

export default router;
