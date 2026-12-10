import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { requireAuth } from '../middleware/auth.middleware.js';
import { asyncRoute } from '../utils/http.js';
import {
  authorizeOwner,
  deleteDraft,
  getDraft,
  saveDraft,
  sendOtp,
  submitKycVerification,
  verifyOtp,
  verifyPhotoHashes,
} from '../controllers/verification.controller.js';

const router = Router();

const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
});

router.use(requireAuth);

router.post('/otp/send', otpLimiter, asyncRoute(sendOtp));
router.post('/otp/verify', otpLimiter, asyncRoute(verifyOtp));
router.post('/kyc', asyncRoute(submitKycVerification));
router.post('/owner-authorize', asyncRoute(authorizeOwner));
router.post('/photos/check-hash', asyncRoute(verifyPhotoHashes));
router.get('/drafts', asyncRoute(getDraft));
router.put('/drafts', asyncRoute(saveDraft));
router.delete('/drafts', asyncRoute(deleteDraft));

export default router;
