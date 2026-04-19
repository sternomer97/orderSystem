const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const { getPool, sql } = require('../config/database');
const { logAction } = require('../middleware/logger');

const generateToken = (user) =>
  jwt.sign(
    { id: user.Id, username: user.Username, email: user.Email, role: user.Role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
  );

/**
 * POST /api/auth/register
 * Creates a new user, hashes the password, and returns a JWT so the
 * client is logged in immediately after registration.
 */
const register = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty())
    return res.status(400).json({ success: false, errors: errors.array() });

  const { username, email, password, role } = req.body;

  try {
    const pool = getPool();

    // Check uniqueness
    const existing = await pool
      .request()
      .input('Email',    sql.NVarChar(100), email)
      .input('Username', sql.NVarChar(50),  username)
      .query('SELECT Id FROM Users WHERE Email = @Email OR Username = @Username');

    if (existing.recordset.length > 0)
      return res.status(409).json({ success: false, message: 'Email or username already in use' });

    const passwordHash = await bcrypt.hash(password, 10);

    const result = await pool
      .request()
      .input('Username',     sql.NVarChar(50),  username)
      .input('Email',        sql.NVarChar(100), email)
      .input('PasswordHash', sql.NVarChar(255), passwordHash)
      .input('Role',         sql.NVarChar(20),  role)
      .query(`
        INSERT INTO Users (Username, Email, PasswordHash, Role)
        OUTPUT INSERTED.*
        VALUES (@Username, @Email, @PasswordHash, @Role)
      `);

    const newUser = result.recordset[0];
    await logAction(newUser.Id, username, role, 'REGISTER', `New ${role} registered`, req.ip);

    const token = generateToken(newUser);
    return res.status(201).json({
      success: true,
      message: 'Registration successful',
      token,
      user: { id: newUser.Id, username, email, role },
    });
  } catch (err) {
    console.error('[Auth] Register error:', err);
    return res.status(500).json({ success: false, message: 'Registration failed' });
  }
};

/**
 * POST /api/auth/login
 * Verifies email + password and returns a JWT on success.
 * Always returns 401 for both "not found" and "wrong password" to avoid
 * leaking whether an email address is registered.
 */
const login = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty())
    return res.status(400).json({ success: false, errors: errors.array() });

  const { email, password } = req.body;

  try {
    const pool = getPool();

    const result = await pool
      .request()
      .input('Email', sql.NVarChar(100), email)
      .query('SELECT * FROM Users WHERE Email = @Email AND IsActive = 1');

    if (result.recordset.length === 0)
      return res.status(401).json({ success: false, message: 'Invalid credentials' });

    const user = result.recordset[0];
    const isMatch = await bcrypt.compare(password, user.PasswordHash);

    if (!isMatch) {
      await logAction(user.Id, user.Username, user.Role, 'LOGIN_FAILED', 'Wrong password', req.ip);
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    await logAction(user.Id, user.Username, user.Role, 'LOGIN', 'Successful login', req.ip);

    const token = generateToken(user);
    return res.json({
      success: true,
      message: 'Login successful',
      token,
      user: { id: user.Id, username: user.Username, email: user.Email, role: user.Role },
    });
  } catch (err) {
    console.error('[Auth] Login error:', err);
    return res.status(500).json({ success: false, message: 'Login failed' });
  }
};

/**
 * POST /api/auth/logout  (requires valid token)
 * JWT is stateless so there is nothing to invalidate server-side.
 * This endpoint exists solely to write a LOGOUT audit log entry.
 */
const logout = async (req, res) => {
  await logAction(req.user.id, req.user.username, req.user.role, 'LOGOUT', 'User logged out', req.ip);
  return res.json({ success: true, message: 'Logged out successfully' });
};

// ─── Get current user ─────────────────────────────────────────────────────────
const getMe = (req, res) => {
  return res.json({ success: true, user: req.user });
};

module.exports = { register, login, logout, getMe };
