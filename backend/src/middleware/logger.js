const { getPool, sql } = require('../config/database');

/**
 * Writes an audit entry to SystemLogs.
 * Called explicitly from controllers after every meaningful action.
 */
const logAction = async (userId, username, role, action, details, ipAddress) => {
  try {
    const pool = getPool();
    await pool
      .request()
      .input('UserId',    sql.Int,           userId    || null)
      .input('Username',  sql.NVarChar(50),  username  || 'anonymous')
      .input('Role',      sql.NVarChar(20),  role      || null)
      .input('Action',    sql.NVarChar(100), action)
      .input('Details',   sql.NVarChar(1000),details   || null)
      .input('IpAddress', sql.NVarChar(45),  ipAddress || null)
      .query(`
        INSERT INTO SystemLogs (UserId, Username, Role, Action, Details, IpAddress)
        VALUES (@UserId, @Username, @Role, @Action, @Details, @IpAddress)
      `);
  } catch (err) {
    // Logging failure must never crash the main request
    console.error('[Logger] Failed to write log:', err.message);
  }
};

module.exports = { logAction };
