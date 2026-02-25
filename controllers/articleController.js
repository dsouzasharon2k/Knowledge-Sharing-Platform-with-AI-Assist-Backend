/**
 * @file articleController.js
 * @description CRUD and search for articles. Enforces author-only edit/delete.
 *              Interacts with articles, users, and categories tables.
 */

const db = require('../config/db');

/**
 * List articles by current user (for dashboard). Same shape as list().
 *
 * @param {Object} req - Express request (req.user.id)
 * @param {Object} res - Express response
 */
async function listMine(req, res) {
  const [rows] = await db.execute(
    `SELECT a.id, a.title, a.summary, a.tags, a.created_at, a.updated_at,
            u.username AS author_name, u.id AS author_id,
            c.name AS category_name, c.id AS category_id
     FROM articles a
     JOIN users u ON a.author_id = u.id
     JOIN categories c ON a.category_id = c.id
     WHERE a.author_id = ?
     ORDER BY a.created_at DESC`,
    [req.user.id]
  );
  const articles = rows.map((r) => ({
    id: r.id,
    title: r.title,
    summary: r.summary,
    author: { id: r.author_id, name: r.author_name },
    category: { id: r.category_id, name: r.category_name },
    tags: r.tags ? r.tags.split(',').map((t) => t.trim()) : [],
    created_at: r.created_at,
    updated_at: r.updated_at,
  }));
  res.json({ success: true, articles });
}

/**
 * List all published articles with author name and category name.
 * Returns title, summary, author, category, tags, date for cards.
 *
 * @param {Object} req - Express request
 * @param {Object} res - Express response
 */
async function list(req, res) {
  const [rows] = await db.execute(
    `SELECT a.id, a.title, a.summary, a.tags, a.created_at, a.updated_at,
            u.username AS author_name, u.id AS author_id,
            c.name AS category_name, c.id AS category_id
     FROM articles a
     JOIN users u ON a.author_id = u.id
     JOIN categories c ON a.category_id = c.id
     ORDER BY a.created_at DESC`
  );
  const articles = rows.map((r) => ({
    id: r.id,
    title: r.title,
    summary: r.summary,
    author: { id: r.author_id, name: r.author_name },
    category: { id: r.category_id, name: r.category_name },
    tags: r.tags ? r.tags.split(',').map((t) => t.trim()) : [],
    created_at: r.created_at,
    updated_at: r.updated_at,
  }));
  res.json({ success: true, articles });
}

/**
 * Get a single article by id with full content and author/category info.
 *
 * @param {Object} req - Express request (params.id)
 * @param {Object} res - Express response
 */
async function getOne(req, res) {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) {
    return res.status(400).json({ success: false, error: 'Invalid article id' });
  }
  const [rows] = await db.execute(
    `SELECT a.id, a.title, a.content, a.summary, a.tags, a.created_at, a.updated_at,
            a.author_id,
            u.username AS author_name,
            c.name AS category_name, c.id AS category_id
     FROM articles a
     JOIN users u ON a.author_id = u.id
     JOIN categories c ON a.category_id = c.id
     WHERE a.id = ?`,
    [id]
  );
  const r = rows[0];
  if (!r) {
    return res.status(404).json({ success: false, error: 'Article not found' });
  }
  res.json({
    success: true,
    article: {
      id: r.id,
      title: r.title,
      content: r.content,
      summary: r.summary,
      author: { id: r.author_id, name: r.author_name },
      category: { id: r.category_id, name: r.category_name },
      tags: r.tags ? r.tags.split(',').map((t) => t.trim()) : [],
      created_at: r.created_at,
      updated_at: r.updated_at,
    },
  });
}

/**
 * Create a new article. Requires auth; author_id = req.user.id.
 *
 * @param {Object} req - Express request (body: title, content, summary?, category_id, tags?)
 * @param {Object} res - Express response
 */
async function create(req, res) {
  const { title, content, summary, category_id, tags } = req.body;
  const author_id = req.user.id;

  const [result] = await db.execute(
    `INSERT INTO articles (title, content, summary, category_id, tags, author_id)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      title,
      content,
      summary || null,
      category_id,
      typeof tags === 'string' ? tags : (Array.isArray(tags) ? tags.join(', ') : tags) || null,
      author_id,
    ]
  );
  const id = result.insertId;
  const [rows] = await db.execute(
    `SELECT a.id, a.title, a.content, a.summary, a.tags, a.created_at, a.updated_at,
            a.author_id, u.username AS author_name,
            c.name AS category_name, c.id AS category_id
     FROM articles a
     JOIN users u ON a.author_id = u.id
     JOIN categories c ON a.category_id = c.id
     WHERE a.id = ?`,
    [id]
  );
  const r = rows[0];
  res.status(201).json({
    success: true,
    article: {
      id: r.id,
      title: r.title,
      content: r.content,
      summary: r.summary,
      author: { id: r.author_id, name: r.author_name },
      category: { id: r.category_id, name: r.category_name },
      tags: r.tags ? r.tags.split(',').map((t) => t.trim()) : [],
      created_at: r.created_at,
      updated_at: r.updated_at,
    },
  });
}

/**
 * Update an article. Author only; 403 if req.user.id !== article.author_id.
 *
 * @param {Object} req - Express request (params.id, body: title?, content?, summary?, category_id?, tags?)
 * @param {Object} res - Express response
 */
async function update(req, res) {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) {
    return res.status(400).json({ success: false, error: 'Invalid article id' });
  }

  const [rows] = await db.execute('SELECT author_id FROM articles WHERE id = ?', [id]);
  const article = rows[0];
  if (!article) {
    return res.status(404).json({ success: false, error: 'Article not found' });
  }
  if (article.author_id !== req.user.id) {
    return res.status(403).json({ success: false, error: 'Only the author can edit this article' });
  }

  const { title, content, summary, category_id, tags } = req.body;
  const updates = [];
  const values = [];
  if (title !== undefined) {
    updates.push('title = ?');
    values.push(title);
  }
  if (content !== undefined) {
    updates.push('content = ?');
    values.push(content);
  }
  if (summary !== undefined) {
    updates.push('summary = ?');
    values.push(summary);
  }
  if (category_id !== undefined) {
    updates.push('category_id = ?');
    values.push(category_id);
  }
  if (tags !== undefined) {
    updates.push('tags = ?');
    values.push(typeof tags === 'string' ? tags : (Array.isArray(tags) ? tags.join(', ') : null));
  }
  if (updates.length === 0) {
    return res.status(400).json({ success: false, error: 'No fields to update' });
  }
  values.push(id);
  await db.execute(`UPDATE articles SET ${updates.join(', ')} WHERE id = ?`, values);

  const [updated] = await db.execute(
    `SELECT a.id, a.title, a.content, a.summary, a.tags, a.created_at, a.updated_at,
            a.author_id, u.username AS author_name,
            c.name AS category_name, c.id AS category_id
     FROM articles a
     JOIN users u ON a.author_id = u.id
     JOIN categories c ON a.category_id = c.id
     WHERE a.id = ?`,
    [id]
  );
  const r = updated[0];
  res.json({
    success: true,
    article: {
      id: r.id,
      title: r.title,
      content: r.content,
      summary: r.summary,
      author: { id: r.author_id, name: r.author_name },
      category: { id: r.category_id, name: r.category_name },
      tags: r.tags ? r.tags.split(',').map((t) => t.trim()) : [],
      created_at: r.created_at,
      updated_at: r.updated_at,
    },
  });
}

/**
 * Delete an article. Author only; 403 if not author.
 *
 * @param {Object} req - Express request (params.id)
 * @param {Object} res - Express response
 */
async function remove(req, res) {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) {
    return res.status(400).json({ success: false, error: 'Invalid article id' });
  }

  const [rows] = await db.execute('SELECT author_id FROM articles WHERE id = ?', [id]);
  const article = rows[0];
  if (!article) {
    return res.status(404).json({ success: false, error: 'Article not found' });
  }
  if (article.author_id !== req.user.id) {
    return res.status(403).json({ success: false, error: 'Only the author can delete this article' });
  }

  await db.execute('DELETE FROM articles WHERE id = ?', [id]);
  res.json({ success: true, message: 'Article deleted' });
}

/**
 * Search articles by query (title, content, tags) and optional category filter.
 * GET /api/articles/search?q=...&category=...
 * If no q, returns list filtered by category only.
 *
 * @param {Object} req - Express request (query: q, category)
 * @param {Object} res - Express response
 */
async function search(req, res) {
  const { q, category } = req.query;
  let sql = `SELECT a.id, a.title, a.summary, a.tags, a.created_at, a.updated_at,
                    u.username AS author_name, u.id AS author_id,
                    c.name AS category_name, c.id AS category_id
             FROM articles a
             JOIN users u ON a.author_id = u.id
             JOIN categories c ON a.category_id = c.id
             WHERE 1=1`;
  const params = [];

  if (category) {
    sql += ' AND c.id = ?';
    params.push(parseInt(category, 10) || 0);
  }
  if (q && q.trim()) {
    // Use LIKE for portability; FULLTEXT would require minimum word length etc.
    const term = `%${q.trim()}%`;
    sql += ' AND (a.title LIKE ? OR a.content LIKE ? OR a.tags LIKE ?)';
    params.push(term, term, term);
  }
  sql += ' ORDER BY a.created_at DESC';

  const [rows] = await db.execute(sql, params);
  const articles = rows.map((r) => ({
    id: r.id,
    title: r.title,
    summary: r.summary,
    author: { id: r.author_id, name: r.author_name },
    category: { id: r.category_id, name: r.category_name },
    tags: r.tags ? r.tags.split(',').map((t) => t.trim()) : [],
    created_at: r.created_at,
    updated_at: r.updated_at,
  }));
  res.json({ success: true, articles });
}

module.exports = { list, listMine, getOne, create, update, remove, search };
