/**
 * @file aiService.js
 * @description AI operations: improve text, summarize, suggest tags.
 *              Uses Gemini API when GEMINI_API_KEY is set; otherwise uses mock responses.
 */

const {
  mockImproveContent,
  mockSummarizeContent,
  mockSuggestTags,
} = require('./aiMock');

// Trim so empty string or whitespace in .env is treated as "not set"
const GEMINI_API_KEY = (process.env.GEMINI_API_KEY || '').trim();
// Use a stable model name; 404 = model not found (e.g. gemini-1.5-flash may be deprecated/renamed)
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

/**
 * Strip HTML tags for plain-text prompts (Gemini works with plain text).
 * @param {string} html
 * @returns {string}
 */
function stripHtml(html) {
  if (!html || typeof html !== 'string') return '';
  return html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

/** Sleep for ms (used for 429 retry delay). */
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Call Gemini API with a text prompt. Returns the generated text or null on failure.
 * On 429 (quota exceeded), retries once after the suggested delay; then falls back to null (mock).
 *
 * @param {string} prompt - User prompt
 * @returns {Promise<string|null>}
 */
async function callGemini(prompt, isRetry = false) {
  if (!GEMINI_API_KEY) return null;
  try {
    const res = await fetch(
      `${GEMINI_URL}?key=${encodeURIComponent(GEMINI_API_KEY)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.4,
            maxOutputTokens: 2048,
          },
        }),
      }
    );
    const bodyText = await res.text();

    if (res.status === 429) {
      // Quota exceeded: optional retry after delay, then fall back to mock
      let delaySec = 20;
      try {
        const body = JSON.parse(bodyText);
        const retryInfo = body?.error?.details?.find((d) => d['@type']?.includes('RetryInfo'));
        if (retryInfo?.retryDelay) {
          const s = String(retryInfo.retryDelay).replace('s', '');
          delaySec = Math.min(60, Math.ceil(parseFloat(s) || 20));
        }
      } catch (_) {}
      if (!isRetry) {
        console.warn(`[Gemini] 429 quota exceeded; retrying once in ${delaySec}s...`);
        await sleep(delaySec * 1000);
        return callGemini(prompt, true);
      }
      console.warn('[Gemini] 429 after retry; using mock for this request. Check plan/billing: https://ai.google.dev/gemini-api/docs/rate-limits');
      return null;
    }

    if (!res.ok) {
      console.error('[Gemini] API error', res.status, bodyText);
      return null;
    }
    const data = JSON.parse(bodyText);
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    return text ? text.trim() : null;
  } catch (err) {
    console.error('[Gemini] Request failed', err.message);
    return null;
  }
}

/**
 * Improve content by action. Real Gemini when key set; else mock.
 * Response shape: { improvedText: string }
 *
 * @param {string} content - Raw or HTML content
 * @param {string} action - rewrite | grammar | concise | suggest-title
 * @returns {Promise<{ improvedText: string }>}
 */
async function improveContent(content, action) {
  const validActions = ['rewrite', 'grammar', 'concise', 'suggest-title'];
  const actionType = validActions.includes(action) ? action : 'rewrite';
  const text = stripHtml(content);

  const prompts = {
    rewrite: `Rewrite the following text to be clearer and more engaging. Keep the same meaning. Return only the rewritten text.\n\n${text}`,
    grammar: `Fix grammar and spelling in the following text. Return only the corrected text.\n\n${text}`,
    concise: `Make the following text more concise. Keep the main points. Return only the shortened text.\n\n${text}`,
    'suggest-title': `Suggest a short, catchy title (one line, no quotes) for the following text. Return only the title.\n\n${text}`,
  };
  const prompt = prompts[actionType];

  const result = await callGemini(prompt);
  if (result != null) {
    return { improvedText: result };
  }
  const mock = await mockImproveContent(content, actionType);
  return { improvedText: mock };
}

/**
 * Summarize content. Real Gemini when key set; else mock.
 *
 * @param {string} content - Raw or HTML content
 * @returns {Promise<{ summary: string }>}
 */
async function summarizeContent(content) {
  const text = stripHtml(content);
  const prompt = `Summarize the following in 1-3 short sentences. Return only the summary.\n\n${text}`;
  const result = await callGemini(prompt);
  if (result != null) {
    return { summary: result };
  }
  const mock = await mockSummarizeContent(content);
  return { summary: mock };
}

/**
 * Suggest tags for content. Real Gemini when key set; else mock.
 * Returns array of strings (e.g. ["javascript", "nodejs"]).
 *
 * @param {string} content - Raw or HTML content
 * @returns {Promise<{ tags: string[] }>}
 */
async function suggestTags(content) {
  const text = stripHtml(content);
  const prompt = `Suggest 3-6 topic tags (single words or short phrases, lowercase, comma-separated) for the following text. Return only the tags, no numbering or explanation.\n\n${text}`;
  const result = await callGemini(prompt);
  if (result != null) {
    const tags = result
      .split(/[,;]/)
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean);
    return { tags: tags.slice(0, 8) };
  }
  const mock = await mockSuggestTags(content);
  return { tags: Array.isArray(mock) ? mock : [mock] };
}

module.exports = {
  improveContent,
  summarizeContent,
  suggestTags,
};
