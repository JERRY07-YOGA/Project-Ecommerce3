import { Router } from 'express';
import {
  getSession,
  login,
  logout,
  signup,
  updateProfile
} from '../controllers/authController.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.post('/signup', asyncHandler(signup));
router.post('/login', asyncHandler(login));
router.post('/logout', asyncHandler(logout));
router.get('/session', requireAuth, asyncHandler(getSession));
router.put('/profile', requireAuth, asyncHandler(updateProfile));

export default router;
