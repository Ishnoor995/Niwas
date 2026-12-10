import { Router } from 'express';
import { requireAdmin, requireAuth } from '../middleware/auth.middleware.js';
import { asyncRoute } from '../utils/http.js';
import {
  deleteAdminProperty,
  getAdminHistory,
  getAdminInquiries,
  getAdminProperties,
  getAdminReports,
  getAdminUsers,
  getAdminVisits,
  getDashboard,
  patchAdminInquiry,
  patchAdminUser,
  patchAdminVisit,
  patchPropertyStatus,
  patchPropertyVerification,
  patchReportStatus,
  postPropertyClarification,
} from '../controllers/admin.controller.js';

const router = Router();

router.use(requireAuth, requireAdmin);

router.get('/dashboard', asyncRoute(getDashboard));
router.get('/properties', asyncRoute(getAdminProperties));
router.patch('/properties/:id/verification', asyncRoute(patchPropertyVerification));
router.patch('/properties/:id/status', asyncRoute(patchPropertyStatus));
router.post('/properties/:id/request-info', asyncRoute(postPropertyClarification));
router.delete('/properties/:id', asyncRoute(deleteAdminProperty));

router.get('/reports', asyncRoute(getAdminReports));
router.patch('/reports/:id', asyncRoute(patchReportStatus));

router.get('/users', asyncRoute(getAdminUsers));
router.patch('/users/:id', asyncRoute(patchAdminUser));

router.get('/inquiries', asyncRoute(getAdminInquiries));
router.patch('/inquiries/:id', asyncRoute(patchAdminInquiry));

router.get('/visits', asyncRoute(getAdminVisits));
router.patch('/visits/:id', asyncRoute(patchAdminVisit));

router.get('/history', asyncRoute(getAdminHistory));

export default router;
