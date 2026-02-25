/**
 * @file aiMock.js
 * @description Mock AI responses for improve, summarize, and suggest-tags.
 *              Used when GEMINI_API_KEY is not set. Structure matches real API
 *              response shape so controllers need no branch between mock/real.
 */

/**
 * Mock improve content by action type.
 * Returns a string (improved text) — same shape as real Gemini response.
 *
 * @param {string} content - Raw text or HTML content
 * @param {string} action - One of: rewrite, grammar, concise, suggest-title
 * @returns {Promise<string>} Improved text
 */
async function mockImproveContent(content, action) {
  const trimmed = (content || '').slice(0, 500);
  const actions = {
    rewrite: `[Mock rewrite] Here is a rephrased version: ${trimmed}`,
    grammar: `[Mock grammar fix] Corrected version: ${trimmed}`,
    concise: `[Mock concise] Shorter version: ${trimmed.slice(0, 200)}`,
    'suggest-title': '[Mock] Suggested title: "Getting Started with Your Topic"',
  };
  return Promise.resolve(actions[action] || actions.rewrite);
}

/**
 * Mock summarize content. Returns a short summary string.
 *
 * @param {string} content - Raw text or HTML content
 * @returns {Promise<string>} Short summary
 */
async function mockSummarizeContent(content) {
  const len = (content || '').length;
  return Promise.resolve(
    `[Mock summary] This piece is about ${len} characters and covers key points. Add GEMINI_API_KEY for real summaries.`
  );
}

/**
 * Mock tag suggestions. Returns array of tag strings — same shape as real API.
 *
 * @param {string} content - Raw text or HTML content
 * @returns {Promise<string[]>} Suggested tags
 */
async function mockSuggestTags(content) {
  return Promise.resolve(['mock-tag-1', 'mock-tag-2', 'javascript', 'tutorial']);
}

module.exports = {
  mockImproveContent,
  mockSummarizeContent,
  mockSuggestTags,
};
