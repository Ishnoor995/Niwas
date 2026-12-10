import { Router } from 'express';
import { requireAdmin, requireAuth } from '../middleware/auth.middleware.js';
import { asyncRoute } from '../utils/http.js';
import {
  getVerifierVisits,
  postAuditVerifierVisit,
  postCompleteVerifierVisit,
} from '../controllers/verifier.controller.js';

const router = Router();

router.use(requireAuth, requireAdmin);

router.get('/visits', asyncRoute(getVerifierVisits));
router.post('/visits/:id/complete', asyncRoute(postCompleteVerifierVisit));
router.post('/visits/:id/audit', asyncRoute(postAuditVerifierVisit));

export default router;
