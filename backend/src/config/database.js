// ─── Fake in-memory DB (replaces SQL Server while DB is unavailable) ──────
const { pool, sql } = require('./fakeDb');

const connectDB = async () => {
  console.log('✔ Using in-memory fake DB (SQL Server not connected)');
};

const getPool = () => pool;

module.exports = { connectDB, getPool, sql };
