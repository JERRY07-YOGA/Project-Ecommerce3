import { Router } from 'express';
import {
  createOrder,
  getAllOrders,
  getOrders,
  updateOrderStatus
} from '../controllers/ordersController.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/', requireAuth, asyncHandler(getOrders));
router.post('/', asyncHandler(createOrder));
router.get('/admin/all', requireAdmin, asyncHandler(getAllOrders));
router.patch('/admin/:id/status', requireAdmin, asyncHandler(updateOrderStatus));

export default router;
