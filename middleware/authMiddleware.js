/**
 * @file authMiddleware.js
 * @description JWT verification and logout blacklist.
 *              Protects routes that require authentication; adds req.user.
 */

const jwt = require('jsonwebtoken');

// In-memory blacklist for logged-out tokens (use Redis in production for multi-instance)
const tokenBlacklist = new Set();

/**
 * Adds a token to the blacklist so it cannot be used after logout.
 * @param {string} token - JWT string to invalidate
 */
function addToBlacklist(token) {
  tokenBlacklist.add(token);
}

/**
 * Express middleware: verifies JWT and sets req.user (id, username, email).
 * Returns 401 if missing token, blacklisted, or invalid.
 *
 * @param {Object} req - Express request
 * @param {Object} res - Express response
 * @param {Function} next - Express next
 */
async function verifyToken(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, error: 'Authentication required' });
  }

  const token = authHeader.slice(7);
  if (tokenBlacklist.has(token)) {
    return res.status(401).json({ success: false, error: 'Token invalidated' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: decoded.id };
    next();
  } catch (err) {
    return res.status(401).json({ success: false, error: 'Invalid or expired token' });
  }
}

module.exports = { verifyToken, addToBlacklist };
