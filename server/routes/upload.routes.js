import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware.js';
import { asyncRoute } from '../utils/http.js';
import { handleImageUpload, imageUpload } from '../controllers/upload.controller.js';

const router = Router();

// Only property photos & live capture frames are permitted — property documents are NEVER uploaded.
router.post('/images', requireAuth, imageUpload.array('files', 12), asyncRoute(handleImageUpload));

export default router;
