# SUMMARY — Printing Reservation System
*Personal reference file — do not submit*

---

## What Was Built

A full reservation system for a printing company:
- **Backend**: Node.js + Express
- **Frontend**: React 18 + React Router v6 + Axios
- **DB**: In-memory fake DB (`backend/src/config/fakeDb.js`) — no SQL Server needed
- **Auth**: JWT (Bearer token), bcryptjs for password hashing

---

## Database — In-Memory FakeDB

The system does **not** connect to SQL Server. `backend/src/config/database.js` imports directly from `fakeDb.js`:

```js
// backend/src/config/database.js
const { pool, sql } = require('./fakeDb');
```

The fakeDb mimics the `mssql` pool interface (`pool.request().input(...).query(...)`) so all controllers work without any changes.

**Important:**
- Data is stored **only in memory** — all data resets on every server restart
- No database installation or setup required
- The fakeDb auto-handles stock decrement inside the `INSERT INTO ORDERITEMS` handler (line 172)

### Pre-loaded Demo Data

**Users:**
| Id | Username | Email | Password | Role |
|----|----------|-------|----------|------|
| 1 | customer1 | customer@demo.com | customer123 | customer |
| 2 | manager1 | manager@demo.com | manager123 | warehouse_manager |

**Products (5 items):**
| Name | Stock | Price |
|------|-------|-------|
| כרטיסי ביקור | 100 | 49.99 |
| עלונים A4 | 200 | 29.99 |
| חוברות A5 | 150 | 39.99 |
| פוסטרים A3 | 75 | 59.99 |
| נייר מכתבים | 120 | 34.99 |

Orders, OrderItems, SystemLogs start empty.

### Stock Deduction Logic

Stock is decremented **automatically** inside the fakeDb when order items are inserted — no explicit UPDATE is needed in the controller:

```js
// fakeDb.js — INSERT INTO ORDERITEMS handler (line ~164)
if (up.includes('INSERT INTO ORDERITEMS')) {
  // ... insert item ...
  const prod = db.Products.find(p => p.Id === inputs.ProductId);
  if (prod) prod.Stock -= inputs.Quantity;  // ← stock deducted here
}
```

---

## Critical Files

| File | Purpose |
|------|---------|
| `backend/src/config/fakeDb.js` | In-memory DB with SQL pattern matching |
| `backend/src/config/database.js` | Exports fakeDb pool as if it were mssql |
| `backend/src/middleware/auth.js` | JWT verify + RBAC |
| `backend/src/middleware/logger.js` | Writes to SystemLogs (in-memory) |
| `backend/src/controllers/auth.controller.js` | register / login / logout |
| `frontend/src/context/AuthContext.js` | Session management in React |
| `frontend/src/components/ProtectedRoute.js` | Route-level access control |

---

## Main Flows

### Flow 1 — Customer
```
Register → Login → /customer → Select products → Submit order
→ Order status: "pending" → Warehouse manager confirms → "confirmed"
```

### Flow 2 — Warehouse Manager
```
Login → /warehouse       → View all orders → Confirm / Cancel
       /products/manage  → Add / Edit / Delete products
       /logs             → View full system audit log
```

---

## Startup Order

```bash
# 1. Backend (no DB setup needed)
cd backend && npm install && npm run dev    # → http://localhost:5000
# Output: ✔ Using in-memory fake DB (SQL Server not connected)
#         ✔ Server running on http://localhost:5000

# 2. Frontend
cd frontend && npm install && npm start    # → http://localhost:3000
```

---

## Logged Actions

```
REGISTER         ← every new registration
LOGIN            ← successful login
LOGIN_FAILED     ← wrong password attempt
LOGOUT           ← user logout
CREATE_ORDER     ← customer places an order
CONFIRM_ORDER    ← warehouse manager confirms
CANCEL_ORDER     ← warehouse manager cancels
ADD_PRODUCT      ← new product added
UPDATE_PRODUCT   ← product updated
DELETE_PRODUCT   ← product soft-deleted
```

- **Customer** sees only their own log entries.
- **Warehouse manager** sees all entries across all users.

---

## Validations — Where They Live

**Backend (`express-validator`):**
- `POST /auth/register` — username 3–50 chars, valid email, password ≥ 6 chars, valid role
- `POST /orders` — items array non-empty, productId int, quantity ≥ 1
- `POST/PUT /products` — name non-empty, stock ≥ 0, price ≥ 0

**Frontend (HTML5 + React):**
- `required`, `minLength`, `min`, `type="email"` on every field

**Business logic:**
- Stock availability checked for every item before order is inserted
- Stock is decremented automatically inside the fakeDb on order item creation
- `COALESCE` pattern in fakeDb allows partial product updates (only send changed fields)

---

## Important Notes

- `.env` is excluded from git (listed in `.gitignore`)
- Change `JWT_SECRET` before any production deployment
- Every API route is protected by `authenticate` + `authorize` middleware
- Products use soft delete (`IsActive = 0`) — records are never physically removed
- If switching to real SQL Server: update `database.js` to use mssql connection, and add an explicit `UPDATE Products SET Stock = Stock - @Quantity` in `order.controller.js` after inserting each order item (the real SQL DB won't deduct stock automatically like fakeDb does)
