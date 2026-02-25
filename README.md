# Knowledge Sharing Platform — Backend

REST API for the Knowledge Sharing Platform (Medium + StackOverflow-lite + AI assist). Built with Node.js, Express, MySQL, and JWT auth. AI features use Gemini when `GEMINI_API_KEY` is set; otherwise mock responses are returned.

---

## Approach

### Architecture

- **Express** app with JSON body parsing and CORS. Routes live under `/api/auth`, `/api/articles`, `/api/categories`, and `/api/ai`.
- **MySQL** via `mysql2` (promise API). Connection pool in `config/db.js`; no ORM.
- **Auth**: JWT in `Authorization: Bearer <token>`. Logout invalidates the token in an in-memory blacklist (use Redis in production for multiple instances).
- **AI**: `services/aiService.js` calls Gemini REST API when `GEMINI_API_KEY` is set; otherwise it uses `services/aiMock.js` so the same response shape is returned in both cases.

### Folder structure

```
backend/
  config/       db connection pool
  controllers/  auth, articles, categories, AI
  database/     schema.sql, seed.sql, seed.js
  middleware/    errorHandler, authMiddleware (JWT + blacklist)
  routes/       auth, articles, categories, AI
  services/     aiService.js (Gemini or mock), aiMock.js
  server.js      entry point
  .env.example  env template (never commit .env)
```

### Design decisions

- **Author-only edit/delete**: Checked in article controller by comparing `article.author_id` with `req.user.id` (from JWT).
- **Search**: GET `/api/articles/search?q=&category=` uses `LIKE` on title, content, and tags so it works without FULLTEXT tuning.
- **Categories**: Predefined list (Tech, AI, Backend, Frontend, DevOps); seeded in `database/seed.sql` and `seed.js`.

---

## AI usage

- **Where AI was used**: API and route design, controller structure, JWT/middleware flow, MySQL schema and seed, Gemini vs mock branching, and README wording.
- **What was manually reviewed**: Security (password hashing, author checks, input validation), SQL correctness, env handling, and error responses.
- **AI integration in this repo**: The backend itself integrates with the **Gemini API** (or mock) in `services/aiService.js` and `services/aiMock.js`. No other AI tools are required to run the server.

---

## Setup instructions

### Prerequisites

- Node.js 18+
- MySQL 8 (or compatible)

### Environment variables

Copy `.env.example` to `.env` and set:

```env
PORT=5000
NODE_ENV=development
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=knowledge_platform
JWT_SECRET=your-long-random-secret
FRONTEND_URL=http://localhost:3000
GEMINI_API_KEY=   # optional; leave empty for mock AI responses
```

**Where to add your Gemini API key:** set `GEMINI_API_KEY` in `backend/.env`. Do not commit `.env`. Get a key from [Google AI Studio](https://aistudio.google.com/app/apikey).

### Database

1. Create the database:
   ```sql
   CREATE DATABASE knowledge_platform;
   ```
2. Run the schema:
   ```bash
   mysql -u root -p knowledge_platform < database/schema.sql
   ```
3. Seed (categories + sample users/articles with hashed passwords):
   ```bash
   npm run seed
   ```
   Default user password for seeded users: `password123`.

### Install and run

```bash
npm install
npm run dev
```

Server runs at `http://localhost:5000`. Health check: `GET /health`.

### API overview

| Route | Method | Auth | Description |
|-------|--------|------|-------------|
| `/api/auth/signup` | POST | No | Register (username, email, password) |
| `/api/auth/login` | POST | No | Login → JWT + user |
| `/api/auth/logout` | POST | Yes | Invalidate token |
| `/api/articles` | GET | No | List all articles |
| `/api/articles/my` | GET | Yes | Current user's articles |
| `/api/articles/search?q=&category=` | GET | No | Search and filter |
| `/api/articles/:id` | GET | No | Single article |
| `/api/articles` | POST | Yes | Create article |
| `/api/articles/:id` | PUT | Yes (author) | Update article |
| `/api/articles/:id` | DELETE | Yes (author) | Delete article |
| `/api/categories` | GET | No | List categories |
| `/api/ai/improve` | POST | No | Body: `{ content, action }` — rewrite/grammar/concise/suggest-title |
| `/api/ai/summarize` | POST | No | Body: `{ content }` |
| `/api/ai/suggest-tags` | POST | No | Body: `{ content }` → `{ tags }` |
