# Printing Company Reservation System

A full-stack reservation system for a printing company with two user roles, order management, inventory control, and a complete audit log.

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Backend | Node.js + Express |
| Frontend | React 18 + React Router v6 |
| Database | In-memory (fakeDb — no installation needed) |
| Authentication | JWT (JSON Web Tokens) |

---

## How to Run (Step-by-Step)

### Prerequisites — install these first
- [Node.js v18+](https://nodejs.org) — includes npm
- No database installation needed — the system uses an in-memory store

---

### Step 1 — Start the Backend

Open a terminal in the project root and run:

```bash
cd backend
npm install
npm run dev
```

Expected output:
```
✔ Using in-memory fake DB (SQL Server not connected)
✔ Server running on http://localhost:5000
```

> The backend must stay running. Open a **second terminal** for the next step.

---

### Step 2 — Start the Frontend

In a new terminal:

```bash
cd frontend
npm install
npm start
```

The browser will open automatically at `http://localhost:3000`

---

### Step 3 — Use the System

The app opens on the **Login** page. Use the Navbar links or the in-page links to register:

1. Click **הרשמה** (Register) in the top navigation bar, or click the link at the bottom of the Login page
2. Fill in username, email, password
3. Choose a role:
   - **Customer** — can browse products and place orders
   - **Warehouse Manager** — can manage inventory and confirm orders
4. Click **הרשמה** → you are logged in automatically

**Recommended test flow:**
1. Register as a **Customer** → place an order
2. Open a second browser / incognito window
3. Register as a **Warehouse Manager** → go to Reservations → confirm the order
4. Go to **Logs** to see the full audit trail

---

## Project Structure

```
printing-reservation/
├── backend/
│   ├── src/
│   │   ├── config/        — database connection
│   │   ├── middleware/    — authentication + logging
│   │   ├── routes/        — API route definitions
│   │   └── controllers/   — business logic
│   ├── .env               — environment variables (port, JWT secret, DB name)
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── context/       — session management (JWT)
│   │   ├── components/    — Navbar, ProtectedRoute
│   │   ├── pages/         — all screens
│   │   └── services/      — Axios API client
│   └── package.json
└── database/
    └── schema.sql         — database schema + sample data
```

---

## User Roles

### Customer (`customer`)
- Register / Login
- Browse product catalog
- Place an order (select items + quantities)
- View own order history and status
- View personal activity log

### Warehouse Manager (`warehouse_manager`)
- Register / Login
- View all customer orders (with filter by status)
- Confirm or cancel pending orders
- Add, edit, and delete products (soft delete)
- View full system audit log (all users)

---

## Screens

| Screen | Route | Who can access |
|--------|-------|----------------|
| Login | `/login` | All (unauthenticated) |
| Registration | `/register` | All (unauthenticated) |
| Customer ordering | `/customer` | Customer |
| Reservations list | `/warehouse` | Warehouse Manager |
| Manage products | `/products/manage` | Warehouse Manager |
| Audit logs | `/logs` | All authenticated (filtered by role) |

---

## Navigation

### When not logged in
The top navigation bar shows **כניסה** (Login) and **הרשמה** (Register) links.

### When logged in
The Navbar shows the current username, role, and relevant page links:
- **Customer**: My Orders, Logs, Logout
- **Warehouse Manager**: Orders List, Manage Products, Logs, Logout

---

## API Endpoints

### Auth
```
POST   /api/auth/register   — register new user
POST   /api/auth/login      — login
POST   /api/auth/logout     — logout (requires token)
GET    /api/auth/me         — current user info (requires token)
```

### Products
```
GET    /api/products        — list all active products (any authenticated role)
POST   /api/products        — add product (warehouse_manager only)
PUT    /api/products/:id    — update product (warehouse_manager only)
DELETE /api/products/:id    — soft-delete product (warehouse_manager only)
```

### Orders
```
GET    /api/orders              — orders (customer: own; manager: all)
POST   /api/orders              — place order (customer only)
GET    /api/orders/:id/items    — order line items
PUT    /api/orders/:id/confirm  — confirm order (warehouse_manager only)
PUT    /api/orders/:id/cancel   — cancel order (warehouse_manager only)
```

### Logs
```
GET    /api/logs            — audit log (customer: own; manager: all)
```

---

## Data Model (In-Memory)

Defined in `backend/src/config/fakeDb.js`. Five in-memory arrays:

| Collection | Purpose |
|------------|---------|
| `Users` | Registered users with hashed passwords and role |
| `Products` | Printing products with stock and price (soft delete via `IsActive`) |
| `Orders` | Order headers linked to a customer; status: `pending / confirmed / cancelled` |
| `OrderItems` | Line items per order — stock is decremented automatically on insert |
| `SystemLogs` | Full audit trail of every significant action |

**Pre-loaded on startup**: 2 demo users + 5 printing products. All other collections start empty.

---

## Validation & Session Management

### Input Validation (Backend)
- All inputs validated with `express-validator` before processing
- Email and username uniqueness enforced on registration
- Stock availability checked per item before an order is created
- Role-based access control middleware on every protected route

### Session
- JWT token stored in `localStorage`
- Token automatically attached to every API request via Axios interceptor
- Token expires after 24 hours
- Any 401 response automatically clears the token and redirects to `/login`
- On page reload, the session is restored by validating the stored token via `/auth/me`

### Audit Logs
Every significant action is written to the `SystemLogs` table:

| Action | Who |
|--------|-----|
| `REGISTER` | All |
| `LOGIN` / `LOGIN_FAILED` | All |
| `LOGOUT` | All |
| `CREATE_ORDER` | Customer |
| `CONFIRM_ORDER` / `CANCEL_ORDER` | Warehouse Manager |
| `ADD_PRODUCT` / `UPDATE_PRODUCT` / `DELETE_PRODUCT` | Warehouse Manager |

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| Frontend shows blank page | Make sure the backend is running on port 5000 first |
| "User already exists" on register | That email/username is taken — use a different one |
| Port 3000 already in use | React will ask to use another port — press `Y` |
| Data disappeared after restart | Expected — the in-memory DB resets on every server restart |
