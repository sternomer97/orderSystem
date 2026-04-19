const express = require('express');
const { body } = require('express-validator');
const router = express.Router();

const productController = require('../controllers/product.controller');
const { authenticate, authorize } = require('../middleware/auth');

// GET /api/products  — available to all authenticated users
router.get('/', authenticate, productController.getProducts);

// POST /api/products  — warehouse manager only
router.post(
  '/',
  authenticate,
  authorize('warehouse_manager'),
  [
    body('name').trim().notEmpty().isLength({ max: 100 }),
    body('description').optional().isString().isLength({ max: 500 }),
    body('stock').isInt({ min: 0 }).withMessage('Stock must be >= 0'),
    body('price').isFloat({ min: 0 }).withMessage('Price must be >= 0'),
  ],
  productController.createProduct
);

// PUT /api/products/:id  — warehouse manager only
router.put(
  '/:id',
  authenticate,
  authorize('warehouse_manager'),
  [
    body('name').optional().trim().notEmpty().isLength({ max: 100 }),
    body('description').optional().isString().isLength({ max: 500 }),
    body('stock').optional().isInt({ min: 0 }),
    body('price').optional().isFloat({ min: 0 }),
  ],
  productController.updateProduct
);

// DELETE /api/products/:id  — warehouse manager only (soft delete)
router.delete(
  '/:id',
  authenticate,
  authorize('warehouse_manager'),
  productController.deleteProduct
);

module.exports = router;
