const { validationResult } = require('express-validator');
const { getPool, sql } = require('../config/database');
const { logAction } = require('../middleware/logger');

/**
 * GET /api/products
 * Returns all active products (IsActive = 1). Soft-deleted products are excluded
 * so existing orders that reference them are not broken.
 */
const getProducts = async (_req, res) => {
  try {
    const pool = getPool();
    const result = await pool
      .request()
      .query('SELECT * FROM Products WHERE IsActive = 1 ORDER BY Name');

    return res.json({ success: true, products: result.recordset });
  } catch (err) {
    console.error('[Products] getProducts:', err);
    return res.status(500).json({ success: false, message: 'Failed to fetch products' });
  }
};

/**
 * POST /api/products  (warehouse_manager only)
 * Adds a new product to the catalog.
 */
const createProduct = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty())
    return res.status(400).json({ success: false, errors: errors.array() });

  const { name, description, stock, price } = req.body;

  try {
    const pool = getPool();
    const result = await pool
      .request()
      .input('Name',        sql.NVarChar(100),  name)
      .input('Description', sql.NVarChar(500),  description || null)
      .input('Stock',       sql.Int,             stock)
      .input('Price',       sql.Decimal(10, 2),  price)
      .query(`
        INSERT INTO Products (Name, Description, Stock, Price)
        OUTPUT INSERTED.*
        VALUES (@Name, @Description, @Stock, @Price)
      `);

    await logAction(
      req.user.id, req.user.username, req.user.role,
      'ADD_PRODUCT',
      `Added: ${name} | stock: ${stock} | price: ${price}`,
      req.ip
    );

    return res.status(201).json({ success: true, product: result.recordset[0] });
  } catch (err) {
    console.error('[Products] createProduct:', err);
    return res.status(500).json({ success: false, message: 'Failed to create product' });
  }
};

/**
 * PUT /api/products/:id  (warehouse_manager only)
 * Partial update — only fields present in the request body are changed.
 * COALESCE in the query keeps existing values for omitted fields.
 */
const updateProduct = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty())
    return res.status(400).json({ success: false, errors: errors.array() });

  const { id } = req.params;
  const { name, description, stock, price } = req.body;

  try {
    const pool = getPool();
    const result = await pool
      .request()
      .input('Id',          sql.Int,             parseInt(id))
      .input('Name',        sql.NVarChar(100),   name        ?? null)
      .input('Description', sql.NVarChar(500),   description ?? null)
      .input('Stock',       sql.Int,             stock       ?? null)
      .input('Price',       sql.Decimal(10, 2),  price       ?? null)
      .query(`
        UPDATE Products
        SET
          Name        = COALESCE(@Name,        Name),
          Description = COALESCE(@Description, Description),
          Stock       = COALESCE(@Stock,       Stock),
          Price       = COALESCE(@Price,       Price),
          UpdatedAt   = GETDATE()
        OUTPUT INSERTED.*
        WHERE Id = @Id AND IsActive = 1
      `);

    if (result.recordset.length === 0)
      return res.status(404).json({ success: false, message: 'Product not found' });

    await logAction(
      req.user.id, req.user.username, req.user.role,
      'UPDATE_PRODUCT',
      `Updated product #${id}`,
      req.ip
    );

    return res.json({ success: true, product: result.recordset[0] });
  } catch (err) {
    console.error('[Products] updateProduct:', err);
    return res.status(500).json({ success: false, message: 'Failed to update product' });
  }
};

/**
 * DELETE /api/products/:id  (warehouse_manager only)
 * Soft-delete: sets IsActive = 0 so the product disappears from the catalog
 * but existing order history that references it remains intact.
 */
const deleteProduct = async (req, res) => {
  const { id } = req.params;

  try {
    const pool = getPool();
    const result = await pool
      .request()
      .input('Id', sql.Int, parseInt(id))
      .query(`
        UPDATE Products
        SET IsActive = 0, UpdatedAt = GETDATE()
        OUTPUT INSERTED.Id, INSERTED.Name
        WHERE Id = @Id AND IsActive = 1
      `);

    if (result.recordset.length === 0)
      return res.status(404).json({ success: false, message: 'Product not found' });

    await logAction(
      req.user.id, req.user.username, req.user.role,
      'DELETE_PRODUCT',
      `Deleted product #${id} (${result.recordset[0].Name})`,
      req.ip
    );

    return res.json({ success: true, message: 'Product deleted' });
  } catch (err) {
    console.error('[Products] deleteProduct:', err);
    return res.status(500).json({ success: false, message: 'Failed to delete product' });
  }
};

module.exports = { getProducts, createProduct, updateProduct, deleteProduct };
