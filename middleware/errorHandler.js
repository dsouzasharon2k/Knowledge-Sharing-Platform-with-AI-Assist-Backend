/**
 * @file errorHandler.js
 * @description Global error handling middleware for Express.
 *              Sends consistent JSON error responses and logs server errors.
 */

/**
 * Central error handler. Must be registered after all routes.
 * Sends 500 for unexpected errors; preserves statusCode from thrown errors.
 *
 * @param {Error} err - Error object (may have statusCode or status)
 * @param {Object} req - Express request
 * @param {Object} res - Express response
 * @param {Function} next - Express next (required for 4-arg middleware)
 */
function errorHandler(err, req, res, next) {
  const statusCode = err.statusCode || err.status || 500;
  const message = err.message || 'Internal Server Error';

  // Log server errors for debugging (avoid leaking stack in response)
  if (statusCode >= 500) {
    console.error('[Error]', statusCode, message, err.stack);
  }

  res.status(statusCode).json({
    success: false,
    error: message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
}

module.exports = errorHandler;
