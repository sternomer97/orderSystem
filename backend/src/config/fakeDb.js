const bcrypt = require('bcryptjs');

// ─── Auto-increment counters ───────────────────────────────────────────────
const seq = { Users: 3, Products: 6, Orders: 1, OrderItems: 1, SystemLogs: 1 };
const nextId = (table) => seq[table]++;

// ─── In-memory tables ─────────────────────────────────────────────────────
const db = {
  Users: [
    {
      Id: 1, Username: 'customer1', Email: 'customer@demo.com',
      PasswordHash: bcrypt.hashSync('customer123', 8),
      Role: 'customer', IsActive: 1, CreatedAt: new Date(),
    },
    {
      Id: 2, Username: 'manager1', Email: 'manager@demo.com',
      PasswordHash: bcrypt.hashSync('manager123', 8),
      Role: 'warehouse_manager', IsActive: 1, CreatedAt: new Date(),
    },
  ],
  Products: [
    { Id: 1, Name: 'כרטיסי ביקור',  Description: '500 כרטיסי ביקור סטנדרטיים',    Stock: 100, Price: 49.99, IsActive: 1, CreatedAt: new Date(), UpdatedAt: new Date() },
    { Id: 2, Name: 'עלונים A4',      Description: 'עלוני צבע מלא A4',              Stock: 200, Price: 29.99, IsActive: 1, CreatedAt: new Date(), UpdatedAt: new Date() },
    { Id: 3, Name: 'חוברות A5',      Description: 'חוברות מקופלות A5',             Stock: 150, Price: 39.99, IsActive: 1, CreatedAt: new Date(), UpdatedAt: new Date() },
    { Id: 4, Name: 'פוסטרים A3',     Description: 'פוסטרים איכות גבוהה A3',       Stock: 75,  Price: 59.99, IsActive: 1, CreatedAt: new Date(), UpdatedAt: new Date() },
    { Id: 5, Name: 'נייר מכתבים',    Description: '100 דפי נייר מכתבים מקצועיים', Stock: 120, Price: 34.99, IsActive: 1, CreatedAt: new Date(), UpdatedAt: new Date() },
  ],
  Orders: [],
  OrderItems: [],
  SystemLogs: [],
};

// ─── SQL pattern executor ──────────────────────────────────────────────────
function execute(rawSql, inputs) {
  const s   = rawSql.replace(/\s+/g, ' ').trim();
  const up  = s.toUpperCase();

  // ── USERS ────────────────────────────────────────────────────────────────

  // Uniqueness check: WHERE Email = @Email OR Username = @Username
  if (up.includes('FROM USERS') && up.includes('OR USERNAME')) {
    return { recordset: db.Users.filter(u => u.Email === inputs.Email || u.Username === inputs.Username) };
  }

  // Login: WHERE Email = @Email AND IsActive = 1
  if (up.includes('FROM USERS') && up.includes('ISACTIVE')) {
    return { recordset: db.Users.filter(u => u.Email === inputs.Email && u.IsActive === 1) };
  }

  // Register: INSERT INTO Users
  if (up.includes('INSERT INTO USERS')) {
    const row = {
      Id: nextId('Users'), Username: inputs.Username, Email: inputs.Email,
      PasswordHash: inputs.PasswordHash, Role: inputs.Role,
      IsActive: 1, CreatedAt: new Date(),
    };
    db.Users.push(row);
    return { recordset: [row] };
  }

  // ── PRODUCTS ─────────────────────────────────────────────────────────────

  // GET all active products
  if (up.includes('FROM PRODUCTS') && up.includes('ORDER BY NAME')) {
    return { recordset: db.Products.filter(p => p.IsActive === 1).sort((a, b) => a.Name.localeCompare(b.Name)) };
  }

  // GET by Id with IsActive check (order stock validation)
  if (up.includes('FROM PRODUCTS') && up.includes('@ID') && up.includes('ISACTIVE')) {
    const row = db.Products.find(p => p.Id === inputs.Id && p.IsActive === 1);
    return { recordset: row ? [row] : [] };
  }

  // GET price only (no IsActive check)
  if (up.includes('FROM PRODUCTS') && up.includes('@ID')) {
    const row = db.Products.find(p => p.Id === inputs.Id);
    return { recordset: row ? [{ Price: row.Price }] : [] };
  }

  // CREATE product
  if (up.includes('INSERT INTO PRODUCTS')) {
    const now = new Date();
    const row = {
      Id: nextId('Products'), Name: inputs.Name,
      Description: inputs.Description || null,
      Stock: inputs.Stock, Price: parseFloat(inputs.Price),
      IsActive: 1, CreatedAt: now, UpdatedAt: now,
    };
    db.Products.push(row);
    return { recordset: [row] };
  }

  // SOFT DELETE product: SET IsActive = 0
  if (up.includes('UPDATE PRODUCTS') && up.includes('ISACTIVE = 0')) {
    const idx = db.Products.findIndex(p => p.Id === inputs.Id && p.IsActive === 1);
    if (idx === -1) return { recordset: [] };
    db.Products[idx].IsActive   = 0;
    db.Products[idx].UpdatedAt  = new Date();
    return { recordset: [{ Id: db.Products[idx].Id, Name: db.Products[idx].Name }] };
  }

  // UPDATE product fields: COALESCE pattern
  if (up.includes('UPDATE PRODUCTS') && up.includes('COALESCE')) {
    const idx = db.Products.findIndex(p => p.Id === inputs.Id && p.IsActive === 1);
    if (idx === -1) return { recordset: [] };
    const p = db.Products[idx];
    if (inputs.Name        != null) p.Name        = inputs.Name;
    if (inputs.Description != null) p.Description = inputs.Description;
    if (inputs.Stock       != null) p.Stock       = inputs.Stock;
    if (inputs.Price       != null) p.Price       = parseFloat(inputs.Price);
    p.UpdatedAt = new Date();
    return { recordset: [{ ...p }] };
  }

  // ── ORDERS ───────────────────────────────────────────────────────────────

  // GET order items
  if (up.includes('FROM ORDERITEMS') && up.includes('OI.ORDERID')) {
    const items = db.OrderItems
      .filter(i => i.OrderId === inputs.OrderId)
      .map(i => ({ ...i, ProductName: db.Products.find(p => p.Id === i.ProductId)?.Name }));
    return { recordset: items };
  }

  // GET customer orders (CustomerId input present)
  if (up.includes('FROM ORDERS') && inputs.CustomerId !== undefined) {
    const rows = db.Orders
      .filter(o => o.CustomerId === inputs.CustomerId)
      .sort((a, b) => b.CreatedAt - a.CreatedAt)
      .map(o => ({
        ...o,
        CustomerName: db.Users.find(u => u.Id === o.CustomerId)?.Username,
        ItemCount:    db.OrderItems.filter(i => i.OrderId === o.Id).length,
      }));
    return { recordset: rows };
  }

  // GET all orders (warehouse manager)
  if (up.includes('FROM ORDERS')) {
    const rows = db.Orders
      .sort((a, b) => b.CreatedAt - a.CreatedAt)
      .map(o => ({
        ...o,
        CustomerName: db.Users.find(u => u.Id === o.CustomerId)?.Username,
        ItemCount:    db.OrderItems.filter(i => i.OrderId === o.Id).length,
      }));
    return { recordset: rows };
  }

  // CREATE order
  if (up.includes('INSERT INTO ORDERS')) {
    const now = new Date();
    const row = {
      Id: nextId('Orders'), CustomerId: inputs.CustomerId,
      Status: 'pending', Notes: inputs.Notes || null,
      TotalAmount: parseFloat(inputs.TotalAmount),
      CreatedAt: now, UpdatedAt: now,
    };
    db.Orders.push(row);
    return { recordset: [row] };
  }

  // CREATE order item (also deducts stock)
  if (up.includes('INSERT INTO ORDERITEMS')) {
    const row = {
      Id: nextId('OrderItems'), OrderId: inputs.OrderId,
      ProductId: inputs.ProductId, Quantity: inputs.Quantity,
      UnitPrice: parseFloat(inputs.UnitPrice), Subtotal: parseFloat(inputs.Subtotal),
    };
    db.OrderItems.push(row);
    const prod = db.Products.find(p => p.Id === inputs.ProductId);
    if (prod) prod.Stock -= inputs.Quantity;
    return { recordset: [row] };
  }

  // CONFIRM order
  if (up.includes('UPDATE ORDERS') && up.includes("'CONFIRMED'")) {
    const idx = db.Orders.findIndex(o => o.Id === inputs.Id && o.Status === 'pending');
    if (idx === -1) return { recordset: [] };
    db.Orders[idx].Status    = 'confirmed';
    db.Orders[idx].UpdatedAt = new Date();
    return { recordset: [{ ...db.Orders[idx] }] };
  }

  // CANCEL order
  if (up.includes('UPDATE ORDERS') && up.includes("'CANCELLED'")) {
    const idx = db.Orders.findIndex(o => o.Id === inputs.Id && o.Status === 'pending');
    if (idx === -1) return { recordset: [] };
    db.Orders[idx].Status    = 'cancelled';
    db.Orders[idx].UpdatedAt = new Date();
    return { recordset: [{ ...db.Orders[idx] }] };
  }

  // ── SYSTEM LOGS ──────────────────────────────────────────────────────────

  // GET logs for specific user
  if (up.includes('FROM SYSTEMLOGS') && up.includes('WHERE USERID')) {
    return {
      recordset: db.SystemLogs
        .filter(l => l.UserId === inputs.UserId)
        .sort((a, b) => b.CreatedAt - a.CreatedAt),
    };
  }

  // GET all logs
  if (up.includes('FROM SYSTEMLOGS')) {
    return { recordset: [...db.SystemLogs].sort((a, b) => b.CreatedAt - a.CreatedAt) };
  }

  // INSERT log
  if (up.includes('INSERT INTO SYSTEMLOGS')) {
    const row = {
      Id: nextId('SystemLogs'), UserId: inputs.UserId || null,
      Username: inputs.Username || 'anonymous', Role: inputs.Role || null,
      Action: inputs.Action, Details: inputs.Details || null,
      IpAddress: inputs.IpAddress || null, CreatedAt: new Date(),
    };
    db.SystemLogs.push(row);
    return { recordset: [row] };
  }

  console.warn('[FakeDB] Unhandled query:', s.substring(0, 120));
  return { recordset: [] };
}

// ─── Fake pool mimicking mssql pool interface ──────────────────────────────
class FakeRequest {
  constructor() { this.inputs = {}; }
  input(name, _type, value) { this.inputs[name] = value; return this; }
  async query(sql) { return execute(sql, this.inputs); }
}

const pool = { request: () => new FakeRequest() };

// ─── Fake sql type object (types are ignored in fake DB) ──────────────────
const sql = {
  Int:      'Int',
  Bit:      'Bit',
  DateTime2:'DateTime2',
  NVarChar: () => 'NVarChar',
  Decimal:  () => 'Decimal',
};

module.exports = { pool, sql };
