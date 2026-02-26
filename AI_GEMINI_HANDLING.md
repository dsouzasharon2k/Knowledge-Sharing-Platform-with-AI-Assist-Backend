# Gemini API – How Failures Are Handled

When the Gemini API is unavailable (e.g. rate limit, quota, network, or invalid key), the backend **does not return 5xx or fail the request**. It falls back to mock responses so the app keeps working.

---

## Submission highlights (for evaluators)

- **25-second buffer:** Before each Gemini call, the backend allows up to **25 seconds** for a response. If none is received (timeout, API down, network issue), the request is aborted and the backend **falls back to mock** and returns a valid response so the app does not hang.
- **API key fails or is invalid:** In that case the Gemini call fails; the backend uses **mock** and returns a normal response. The user only sees a timeout error if the **entire** request to our backend exceeds the frontend timeout (e.g. 25s).
- **Limit exceeded (429):** When Gemini returns 429 (quota/rate limit), the backend **retries once** after a delay, then **redirects to mock** and returns a normal response. The user still gets a result (from mock), not a hard error.

---

## Why does "Generating…" take so long?

| Scenario | What happens | Typical time |
|----------|----------------|---------------|
| **No `GEMINI_API_KEY`** | Backend uses **mock** only (no call to Google). | **Instant** (milliseconds). |
| **Gemini API (key set)** | Backend sends your text to Google’s servers and waits for the model’s response. | **3–15+ seconds** (depends on content length, network, and Google’s load). |
| **Slow or stuck Gemini** | Backend aborts the request after **25 seconds** and falls back to **mock**. | At most ~25s, then you get a mock result. |

So “generating” is slow mainly when **real Gemini** is used: it’s a remote API call. For **fast demos**, leave `GEMINI_API_KEY` unset so the backend uses mocks and responses are instant.

---

## Where it’s implemented

- **`services/aiService.js`**: calls Gemini when `GEMINI_API_KEY` is set; on any failure it uses **`services/aiMock.js`** and returns the same response shape to the client.

---

## Cases handled

| Case | Behavior |
|------|----------|
| **No API key** | Uses mock only (no Gemini call). |
| **429 (rate limit / quota)** | Retries **once** after a delay (from API `RetryInfo` or 20s). If still 429, falls back to mock and logs a warning. |
| **Other non-OK (4xx/5xx)** | Logs error, returns `null` from `callGemini`, then mock is used. |
| **Network / timeout / throw** | Caught in `callGemini`, returns `null`, then mock is used. |

So the **client always gets** `{ success: true, improvedText }` or `{ summary }` or `{ tags }` when the request is valid. The client only sees an error for **validation** (e.g. missing `content`) via `error` in the JSON or 400.

---

## Frontend impact

- **ArticleEdit** (Improve with AI, Suggest Tags) shows “AI request failed” only when the **backend returns an error** (e.g. 400). If the backend uses the mock after a Gemini failure, the response is still 200 with data, so the user gets a result (from the mock) and no error message.
- No special “Gemini limit” message is shown unless you later add a backend header or field indicating “mock used” and surface it in the UI.

---

## Production notes

- Set **`GEMINI_API_KEY`** in production for real AI; without it, only mocks are used.
- For 429s, check [Gemini rate limits and billing](https://ai.google.dev/gemini-api/docs/rate-limits). Optional: add more retries or a queue for production.
- Optional: add response header or `source: 'mock' | 'gemini'` in JSON so the frontend can show “AI temporarily unavailable; suggestion is placeholder” if desired.
