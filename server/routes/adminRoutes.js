import { Router } from 'express';
import {
  createCoupon,
  deleteAdminUser,
  deleteCoupon,
  exportOrdersCsv,
  getAdminOrders,
  getAdminProducts,
  getAdminReviews,
  getAdminUsers,
  getCoupons,
  getInventory,
  getOverview,
  getSettings,
  updateAdminOrder,
  updateAdminReview,
  updateAdminUser,
  updateCoupon,
  updateSettings
} from '../controllers/adminController.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { requireAdmin } from '../middleware/auth.js';

const router = Router();

router.use(requireAdmin);

router.get('/overview', asyncHandler(getOverview));
router.get('/products', asyncHandler(getAdminProducts));
router.get('/orders', asyncHandler(getAdminOrders));
router.get('/orders/export', asyncHandler(exportOrdersCsv));
router.patch('/orders/:id', asyncHandler(updateAdminOrder));
router.get('/users', asyncHandler(getAdminUsers));
router.patch('/users/:id', asyncHandler(updateAdminUser));
router.delete('/users/:id', asyncHandler(deleteAdminUser));
router.get('/reviews', asyncHandler(getAdminReviews));
router.patch('/reviews/:productId/:reviewId', asyncHandler(updateAdminReview));
router.get('/coupons', asyncHandler(getCoupons));
router.post('/coupons', asyncHandler(createCoupon));
router.put('/coupons/:id', asyncHandler(updateCoupon));
router.delete('/coupons/:id', asyncHandler(deleteCoupon));
router.get('/inventory', asyncHandler(getInventory));
router.get('/settings', asyncHandler(getSettings));
router.put('/settings', asyncHandler(updateSettings));

export default router;
