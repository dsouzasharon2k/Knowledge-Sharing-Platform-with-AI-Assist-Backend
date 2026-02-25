/**
 * @file articleRoutes.js
 * @description Article API routes: list, get one, create, update, delete, search.
 *              Create/update/delete require auth; update/delete are author-only.
 */

const express = require('express');
const { body, param, query, validationResult } = require('express-validator');
const articleController = require('../controllers/articleController');
const { verifyToken } = require('../middleware/authMiddleware');

const router = express.Router();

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

// GET /api/articles/search?q=&category= — search and filter (before /:id to avoid "search" as id)
router.get(
  '/search',
  [
    query('category').optional().isInt().toInt(),
  ],
  handleValidation,
  articleController.search
);

// GET /api/articles/my — current user's articles (auth required)
router.get('/my', verifyToken, articleController.listMine);

// GET /api/articles — list all
router.get('/', articleController.list);

// GET /api/articles/:id — single article
router.get(
  '/:id',
  [param('id').isInt({ min: 1 }).toInt()],
  handleValidation,
  articleController.getOne
);

// POST /api/articles — create (auth required)
router.post(
  '/',
  verifyToken,
  [
    body('title').trim().isLength({ min: 1, max: 500 }).withMessage('Title required (max 500 chars)'),
    body('content').notEmpty().withMessage('Content required'),
    body('category_id').isInt({ min: 1 }).toInt().withMessage('Valid category_id required'),
    body('summary').optional().trim(),
    body('tags').optional(),
  ],
  handleValidation,
  articleController.create
);

// PUT /api/articles/:id — update (author only, enforced in controller)
router.put(
  '/:id',
  verifyToken,
  [
    param('id').isInt({ min: 1 }).toInt(),
    body('title').optional().trim().isLength({ min: 1, max: 500 }),
    body('content').optional(),
    body('summary').optional().trim(),
    body('category_id').optional().isInt({ min: 1 }).toInt(),
    body('tags').optional(),
  ],
  handleValidation,
  articleController.update
);

// DELETE /api/articles/:id — delete (author only)
router.delete(
  '/:id',
  verifyToken,
  [param('id').isInt({ min: 1 }).toInt()],
  handleValidation,
  articleController.remove
);

module.exports = router;
