const { validationResult } = require('express-validator');
const { getPool, sql } = require('../config/database');
const { logAction } = require('../middleware/logger');

/**
 * GET /api/orders
 * Role-aware: customers receive only their own orders; managers receive all.
 * ItemCount is computed via a subquery so the client doesn't need a second request.
 */
const getOrders = async (req, res) => {
  try {
    const pool = getPool();
    const request = pool.request();
    let query;

    if (req.user.role === 'customer') {
      request.input('CustomerId', sql.Int, req.user.id);
      query = `
        SELECT o.*, u.Username AS CustomerName,
               (SELECT COUNT(*) FROM OrderItems WHERE OrderId = o.Id) AS ItemCount
        FROM Orders o
        JOIN Users u ON o.CustomerId = u.Id
        WHERE o.CustomerId = @CustomerId
        ORDER BY o.CreatedAt DESC
      `;
    } else {
      query = `
        SELECT o.*, u.Username AS CustomerName,
               (SELECT COUNT(*) FROM OrderItems WHERE OrderId = o.Id) AS ItemCount
        FROM Orders o
        JOIN Users u ON o.CustomerId = u.Id
        ORDER BY o.CreatedAt DESC
      `;
    }

    const result = await request.query(query);
    return res.json({ success: true, orders: result.recordset });
  } catch (err) {
    console.error('[Orders] getOrders:', err);
    return res.status(500).json({ success: false, message: 'Failed to fetch orders' });
  }
};

/**
 * GET /api/orders/:id/items
 * Returns line items for a specific order, joined with the product name.
 */
const getOrderItems = async (req, res) => {
  const { id } = req.params;
  try {
    const pool = getPool();
    const result = await pool
      .request()
      .input('OrderId', sql.Int, parseInt(id))
      .query(`
        SELECT oi.*, p.Name AS ProductName
        FROM OrderItems oi
        JOIN Products p ON oi.ProductId = p.Id
        WHERE oi.OrderId = @OrderId
      `);

    return res.json({ success: true, items: result.recordset });
  } catch (err) {
    console.error('[Orders] getOrderItems:', err);
    return res.status(500).json({ success: false, message: 'Failed to fetch order items' });
  }
};

/**
 * POST /api/orders  (customer only)
 * Places a new order. Stock is validated for all items before any row is
 * inserted; the fakeDb deducts stock automatically on OrderItems insert.
 */
const createOrder = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty())
    return res.status(400).json({ success: false, errors: errors.array() });

  const { items, notes } = req.body;

  try {
    const pool = getPool();
    let totalAmount = 0;

    // Pre-flight stock check: validate ALL items before inserting anything.
    // Failing mid-insert (after some rows are already written) would leave
    // the order in a partial state with no clean rollback in the fakeDb.
    for (const item of items) {
      const prod = await pool
        .request()
        .input('Id', sql.Int, item.productId)
        .query('SELECT Id, Name, Price, Stock FROM Products WHERE Id = @Id AND IsActive = 1');

      if (prod.recordset.length === 0)
        return res.status(404).json({ success: false, message: `Product ${item.productId} not found` });

      const p = prod.recordset[0];
      if (p.Stock < item.quantity)
        return res.status(400).json({ success: false, message: `Insufficient stock for "${p.Name}"` });

      totalAmount += parseFloat(p.Price) * item.quantity;
    }

    // Insert order header
    const orderResult = await pool
      .request()
      .input('CustomerId',  sql.Int,            req.user.id)
      .input('Notes',       sql.NVarChar(500),  notes || null)
      .input('TotalAmount', sql.Decimal(10, 2), totalAmount)
      .query(`
        INSERT INTO Orders (CustomerId, Notes, TotalAmount)
        OUTPUT INSERTED.*
        VALUES (@CustomerId, @Notes, @TotalAmount)
      `);

    const order = orderResult.recordset[0];

    // Insert line items
    for (const item of items) {
      const prod = await pool
        .request()
        .input('Id', sql.Int, item.productId)
        .query('SELECT Price FROM Products WHERE Id = @Id');

      const unitPrice = parseFloat(prod.recordset[0].Price);

      await pool
        .request()
        .input('OrderId',   sql.Int,            order.Id)
        .input('ProductId', sql.Int,            item.productId)
        .input('Quantity',  sql.Int,            item.quantity)
        .input('UnitPrice', sql.Decimal(10, 2), unitPrice)
        .input('Subtotal',  sql.Decimal(10, 2), unitPrice * item.quantity)
        .query(`
          INSERT INTO OrderItems (OrderId, ProductId, Quantity, UnitPrice, Subtotal)
          VALUES (@OrderId, @ProductId, @Quantity, @UnitPrice, @Subtotal)
        `);
    }

    await logAction(
      req.user.id, req.user.username, req.user.role,
      'CREATE_ORDER',
      `Order #${order.Id} created | total: $${totalAmount.toFixed(2)} | items: ${items.length}`,
      req.ip
    );

    return res.status(201).json({ success: true, message: 'Order placed successfully', order });
  } catch (err) {
    console.error('[Orders] createOrder:', err);
    return res.status(500).json({ success: false, message: 'Failed to create order' });
  }
};

/**
 * PUT /api/orders/:id/confirm  (warehouse_manager only)
 * Transitions a pending order to confirmed. The WHERE clause guards against
 * double-processing — only a pending order can be confirmed.
 */
const confirmOrder = async (req, res) => {
  const { id } = req.params;
  try {
    const pool = getPool();
    const result = await pool
      .request()
      .input('Id', sql.Int, parseInt(id))
      .query(`
        UPDATE Orders
        SET Status = 'confirmed', UpdatedAt = GETDATE()
        OUTPUT INSERTED.*
        WHERE Id = @Id AND Status = 'pending'
      `);

    if (result.recordset.length === 0)
      return res.status(404).json({ success: false, message: 'Order not found or already processed' });

    await logAction(
      req.user.id, req.user.username, req.user.role,
      'CONFIRM_ORDER',
      `Confirmed order #${id}`,
      req.ip
    );

    return res.json({ success: true, message: 'Order confirmed', order: result.recordset[0] });
  } catch (err) {
    console.error('[Orders] confirmOrder:', err);
    return res.status(500).json({ success: false, message: 'Failed to confirm order' });
  }
};

/**
 * PUT /api/orders/:id/cancel  (warehouse_manager only)
 * Transitions a pending order to cancelled. Same guard as confirmOrder —
 * already-confirmed orders cannot be cancelled.
 */
const cancelOrder = async (req, res) => {
  const { id } = req.params;
  try {
    const pool = getPool();
    const result = await pool
      .request()
      .input('Id', sql.Int, parseInt(id))
      .query(`
        UPDATE Orders
        SET Status = 'cancelled', UpdatedAt = GETDATE()
        OUTPUT INSERTED.*
        WHERE Id = @Id AND Status = 'pending'
      `);

    if (result.recordset.length === 0)
      return res.status(404).json({ success: false, message: 'Order not found or already processed' });

    await logAction(
      req.user.id, req.user.username, req.user.role,
      'CANCEL_ORDER',
      `Cancelled order #${id}`,
      req.ip
    );

    return res.json({ success: true, message: 'Order cancelled', order: result.recordset[0] });
  } catch (err) {
    console.error('[Orders] cancelOrder:', err);
    return res.status(500).json({ success: false, message: 'Failed to cancel order' });
  }
};

module.exports = { getOrders, getOrderItems, createOrder, confirmOrder, cancelOrder };
