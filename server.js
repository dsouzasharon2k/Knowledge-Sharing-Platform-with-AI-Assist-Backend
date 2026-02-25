/**
 * @file server.js
 * @description Entry point for the Knowledge Sharing Platform API.
 *              Loads env, mounts CORS and JSON middleware, and registers routes.
 */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const errorHandler = require('./middleware/errorHandler');
const authRoutes = require('./routes/authRoutes');
const articleRoutes = require('./routes/articleRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const aiRoutes = require('./routes/aiRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

// Allow frontend origin; accept JSON bodies
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:3000', credentials: true }));
app.use(express.json());

// Health check for deployment/load balancers
app.get('/health', (req, res) => {
  res.json({ ok: true, message: 'Knowledge Platform API' });
});

app.use('/api/auth', authRoutes);
app.use('/api/articles', articleRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/ai', aiRoutes);

// 404 for unknown routes
app.use((req, res) => {
  res.status(404).json({ success: false, error: 'Not Found' });
});

// Global error handler (must be last)
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  const key = (process.env.GEMINI_API_KEY || '').trim();
  console.log(`AI: ${key ? 'Using Gemini API' : 'Using MOCK (set GEMINI_API_KEY in backend/.env for real AI)'}`);
});
