const { getPool, sql } = require('../config/database');

/**
 * GET /api/logs
 * Role-aware: customers see only their own entries; warehouse managers see all.
 * Filtering is done in the query rather than post-fetch to avoid loading
 * the full log table into memory for customer requests.
 */
const getLogs = async (req, res) => {
  try {
    const pool = getPool();
    const request = pool.request();
    let query;

    if (req.user.role === 'customer') {
      request.input('UserId', sql.Int, req.user.id);
      query = `
        SELECT * FROM SystemLogs
        WHERE UserId = @UserId
        ORDER BY CreatedAt DESC
      `;
    } else {
      query = `
        SELECT * FROM SystemLogs
        ORDER BY CreatedAt DESC
      `;
    }

    const result = await request.query(query);
    return res.json({ success: true, logs: result.recordset });
  } catch (err) {
    console.error('[Logs] getLogs:', err);
    return res.status(500).json({ success: false, message: 'Failed to fetch logs' });
  }
};

module.exports = { getLogs };
