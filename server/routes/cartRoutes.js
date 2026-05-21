import { Router } from 'express';
import { getCart, syncCart } from '../controllers/cartController.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/', requireAuth, asyncHandler(getCart));
router.put('/sync', requireAuth, asyncHandler(syncCart));

export default router;
