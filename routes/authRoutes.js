/**
 * @file authRoutes.js
 * @description Auth API routes: signup, login, logout.
 *              Uses express-validator for input validation.
 */

const express = require('express');
const { body, validationResult } = require('express-validator');
const authController = require('../controllers/authController');
const { verifyToken } = require('../middleware/authMiddleware');

const router = express.Router();

// Validation rules reused for signup and login
const signupValidation = [
  body('username').trim().isLength({ min: 2, max: 100 }).withMessage('Username 2–100 chars'),
  body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
  body('password').isLength({ min: 6 }).withMessage('Password at least 6 characters'),
];
const loginValidation = [
  body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
  body('password').notEmpty().withMessage('Password required'),
];

/**
 * Middleware: sends 400 with validation errors if validationResult has errors.
 */
function handleValidation(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      error: errors.array().map((e) => e.msg).join('; '),
    });
  }
  next();
}

// POST /api/auth/signup — register
router.post('/signup', signupValidation, handleValidation, authController.signup);

// POST /api/auth/login — returns JWT
router.post('/login', loginValidation, handleValidation, authController.login);

// POST /api/auth/logout — invalidate token (auth required)
router.post('/logout', verifyToken, authController.logout);

module.exports = router;
