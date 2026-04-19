require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const helmet  = require('helmet');
const morgan  = require('morgan');

const { connectDB } = require('./config/database');
const authRoutes    = require('./routes/auth.routes');
const orderRoutes   = require('./routes/order.routes');
const productRoutes = require('./routes/product.routes');
const logRoutes     = require('./routes/log.routes');

const app  = express();
const PORT = process.env.PORT || 5000;

// ─── Security & parsing middleware ───────────────────────────────────────────
app.use(helmet());
app.use(cors({ origin: 'http://localhost:3000', credentials: true }));
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ─── Routes ──────────────────────────────────────────────────────────────────
app.use('/api/auth',     authRoutes);
app.use('/api/orders',   orderRoutes);
app.use('/api/products', productRoutes);
app.use('/api/logs',     logRoutes);

// Health check
app.get('/api/health', (_req, res) =>
  res.json({ status: 'OK', timestamp: new Date().toISOString() })
);

// 404 handler
app.use((_req, res) =>
  res.status(404).json({ success: false, message: 'Route not found' })
);

// Global error handler
app.use((err, _req, res, _next) => {
  console.error('[App] Unhandled error:', err);
  res.status(500).json({ success: false, message: 'Internal server error' });
});

// ─── Start ───────────────────────────────────────────────────────────────────
const start = async () => {
  await connectDB();
  app.listen(PORT, () =>
    console.log(`✔ Server running on http://localhost:${PORT}`)
  );
};

start();
