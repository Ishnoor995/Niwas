import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware.js';
import { asyncRoute } from '../utils/http.js';
import {
  deleteMySavedProperty,
  getMyInquiries,
  getMyListings,
  getMyProfile,
  getMySavedProperties,
  getMyVisits,
  patchMyProfile,
  putMySavedNote,
  putMySavedProperty,
  updateMyPassword,
} from '../controllers/user.controller.js';

const router = Router();

router.use(requireAuth);

router.get('/me', asyncRoute(getMyProfile));
router.patch('/me', asyncRoute(patchMyProfile));
router.put('/me/password', asyncRoute(updateMyPassword));
router.get('/me/listings', asyncRoute(getMyListings));
router.get('/me/inquiries', asyncRoute(getMyInquiries));
router.get('/me/visits', asyncRoute(getMyVisits));
router.get('/me/saved', asyncRoute(getMySavedProperties));
router.put('/me/saved/:id', asyncRoute(putMySavedProperty));
router.delete('/me/saved/:id', asyncRoute(deleteMySavedProperty));
router.put('/me/saved/:id/note', asyncRoute(putMySavedNote));

export default router;
