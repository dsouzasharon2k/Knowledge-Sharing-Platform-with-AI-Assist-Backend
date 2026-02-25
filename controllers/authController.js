/**
 * @file authController.js
 * @description Handles user signup, login, and logout logic.
 *              Interacts with the users table in MySQL; uses bcrypt and JWT.
 */

const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const { addToBlacklist } = require('../middleware/authMiddleware');

const SALT_ROUNDS = 10;
const JWT_EXPIRY = '7d';

/**
 * Registers a new user.
 * Hashes the password before saving to DB.
 * Returns 400 if email or username already exists.
 *
 * @param {Object} req - Express request (body: username, email, password)
 * @param {Object} res - Express response
 */
async function signup(req, res) {
  const { username, email, password } = req.body;

  // Hash password with bcrypt (salt rounds = 10)
  const password_hash = await bcrypt.hash(password, SALT_ROUNDS);

  try {
    const [result] = await db.execute(
      'INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)',
      [username, email, password_hash]
    );
    const userId = result.insertId;

    // Sign JWT with 7-day expiry for auto-login after signup
    const token = jwt.sign(
      { id: userId },
      process.env.JWT_SECRET,
      { expiresIn: JWT_EXPIRY }
    );

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      token,
      user: { id: userId, username, email },
    });
  } catch (err) {
    // MySQL duplicate key (email or username unique)
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({
        success: false,
        error: 'Email or username already exists',
      });
    }
    throw err;
  }
}

/**
 * Authenticates user with email and password.
 * Returns JWT token and user info on success; 401 on invalid credentials.
 *
 * @param {Object} req - Express request (body: email, password)
 * @param {Object} res - Express response
 */
async function login(req, res) {
  const { email, password } = req.body;

  const [rows] = await db.execute(
    'SELECT id, username, email, password_hash FROM users WHERE email = ?',
    [email]
  );
  const user = rows[0];
  if (!user) {
    return res.status(401).json({ success: false, error: 'Invalid email or password' });
  }

  const match = await bcrypt.compare(password, user.password_hash);
  if (!match) {
    return res.status(401).json({ success: false, error: 'Invalid email or password' });
  }

  const token = jwt.sign(
    { id: user.id },
    process.env.JWT_SECRET,
    { expiresIn: JWT_EXPIRY }
  );

  res.json({
    success: true,
    token,
    user: { id: user.id, username: user.username, email: user.email },
  });
}

/**
 * Logs out by blacklisting the current JWT so it cannot be reused.
 * Client should remove token from storage; backend invalidates it here.
 *
 * @param {Object} req - Express request (must have auth middleware: req.user)
 * @param {Object} res - Express response
 */
async function logout(req, res) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7);
    addToBlacklist(token);
  }
  res.json({ success: true, message: 'Logged out successfully' });
}

module.exports = { signup, login, logout };
