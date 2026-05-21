import { Router } from 'express';
import { getWishlist, syncWishlist } from '../controllers/wishlistController.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/', requireAuth, asyncHandler(getWishlist));
router.put('/sync', requireAuth, asyncHandler(syncWishlist));

export default router;
