import { Router } from 'express';
import {
  createProduct,
  deleteProduct,
  getCategories,
  getProductById,
  getProducts,
  updateProduct
} from '../controllers/productsController.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { requireAdmin } from '../middleware/auth.js';

const router = Router();

router.get('/', asyncHandler(getProducts));
router.get('/categories', asyncHandler(getCategories));
router.get('/:identifier', asyncHandler(getProductById));
router.post('/', requireAdmin, asyncHandler(createProduct));
router.put('/:id', requireAdmin, asyncHandler(updateProduct));
router.delete('/:id', requireAdmin, asyncHandler(deleteProduct));

export default router;
