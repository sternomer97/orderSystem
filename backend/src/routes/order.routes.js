const express = require('express');
const { body } = require('express-validator');
const router = express.Router();

const orderController = require('../controllers/order.controller');
const { authenticate, authorize } = require('../middleware/auth');

// GET /api/orders
// customer  → own orders only
// warehouse → all orders
router.get('/', authenticate, orderController.getOrders);

// GET /api/orders/:id/items
router.get('/:id/items', authenticate, orderController.getOrderItems);

// POST /api/orders  — customer only
router.post(
  '/',
  authenticate,
  authorize('customer'),
  [
    body('items').isArray({ min: 1 }).withMessage('At least one item required'),
    body('items.*.productId').isInt({ min: 1 }),
    body('items.*.quantity').isInt({ min: 1 }),
    body('notes').optional().isString().isLength({ max: 500 }),
  ],
  orderController.createOrder
);

// PUT /api/orders/:id/confirm  — warehouse manager only
router.put('/:id/confirm', authenticate, authorize('warehouse_manager'), orderController.confirmOrder);

// PUT /api/orders/:id/cancel   — warehouse manager only
router.put('/:id/cancel', authenticate, authorize('warehouse_manager'), orderController.cancelOrder);

module.exports = router;
