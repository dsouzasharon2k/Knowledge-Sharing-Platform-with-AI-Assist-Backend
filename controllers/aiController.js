/**
 * @file aiController.js
 * @description Handles AI API requests: improve, summarize, suggest-tags.
 *              Delegates to aiService (Gemini or mock).
 */

const aiService = require('../services/aiService');

/**
 * POST /api/ai/improve — body: { content, action }.
 * action: rewrite | grammar | concise | suggest-title
 *
 * @param {Object} req - Express request
 * @param {Object} res - Express response
 */
async function improve(req, res) {
  const { content, action } = req.body;
  if (!content) {
    return res.status(400).json({ success: false, error: 'content is required' });
  }
  const result = await aiService.improveContent(content, action || 'rewrite');
  res.json({ success: true, ...result });
}

/**
 * POST /api/ai/summarize — body: { content }.
 *
 * @param {Object} req - Express request
 * @param {Object} res - Express response
 */
async function summarize(req, res) {
  const { content } = req.body;
  if (!content) {
    return res.status(400).json({ success: false, error: 'content is required' });
  }
  const result = await aiService.summarizeContent(content);
  res.json({ success: true, ...result });
}

/**
 * POST /api/ai/suggest-tags — body: { content }.
 *
 * @param {Object} req - Express request
 * @param {Object} res - Express response
 */
async function suggestTags(req, res) {
  const { content } = req.body;
  if (!content) {
    return res.status(400).json({ success: false, error: 'content is required' });
  }
  const result = await aiService.suggestTags(content);
  res.json({ success: true, ...result });
}

module.exports = { improve, summarize, suggestTags };
