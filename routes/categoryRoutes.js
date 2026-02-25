/**
 * @file categoryRoutes.js
 * @description Category API: list categories for dropdowns and filters.
 */

const express = require('express');
const db = require('../config/db');

const router = express.Router();

/**
 * GET /api/categories — list all categories (id, name)
 */
router.get('/', async (req, res, next) => {
  try {
    const [rows] = await db.execute('SELECT id, name FROM categories ORDER BY name');
    res.json({ success: true, categories: rows });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
