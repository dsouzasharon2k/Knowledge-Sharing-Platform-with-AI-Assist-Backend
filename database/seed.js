/**
 * @file seed.js
 * @description Runnable seed script for development.
 *              Connects to MySQL, inserts categories, and creates sample users
 *              with real bcrypt password hashes. Run after schema.sql.
 *              Usage: node database/seed.js (from backend folder)
 */

require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');

const SALT_ROUNDS = 10;
const DEFAULT_PASSWORD = 'password123';

/**
 * Creates a MySQL connection using env vars.
 * @returns {Promise<mysql.Connection>}
 */
async function getConnection() {
  return mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'knowledge_platform',
  });
}

/**
 * Seeds categories table with default values.
 * @param {mysql.Connection} conn
 */
async function seedCategories(conn) {
  const categories = ['Tech', 'AI', 'Backend', 'Frontend', 'DevOps'];
  for (const name of categories) {
    await conn.execute(
      'INSERT INTO categories (name) VALUES (?) ON DUPLICATE KEY UPDATE name = VALUES(name)',
      [name]
    );
  }
  console.log('Categories seeded.');
}

/**
 * Seeds users with hashed passwords. Idempotent by email.
 * @param {mysql.Connection} conn
 */
async function seedUsers(conn) {
  const hashedPassword = await bcrypt.hash(DEFAULT_PASSWORD, SALT_ROUNDS);
  const users = [
    { username: 'alice', email: 'alice@example.com' },
    { username: 'bob', email: 'bob@example.com' },
  ];
  for (const u of users) {
    await conn.execute(
      `INSERT INTO users (username, email, password_hash)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash)`,
      [u.username, u.email, hashedPassword]
    );
  }
  console.log('Users seeded (password for both: ' + DEFAULT_PASSWORD + ').');
}

/**
 * Seeds sample articles. Fetches category and user IDs from DB.
 * @param {mysql.Connection} conn
 */
async function seedArticles(conn) {
  const [[{ id: techId }]] = await conn.query(
    "SELECT id FROM categories WHERE name = 'Tech' LIMIT 1"
  );
  const [[{ id: aiId }]] = await conn.query(
    "SELECT id FROM categories WHERE name = 'AI' LIMIT 1"
  );
  const [[{ id: aliceId }]] = await conn.query(
    "SELECT id FROM users WHERE username = 'alice' LIMIT 1"
  );
  const [[{ id: bobId }]] = await conn.query(
    "SELECT id FROM users WHERE username = 'bob' LIMIT 1"
  );

  const articles = [
    {
      title: 'Getting Started with Node.js and Express',
      content: '<p>Node.js is a powerful runtime for building server-side applications. Express is the most popular web framework. Together they enable fast, scalable APIs.</p><p>In this article we cover setup, routing, and middleware.</p>',
      summary: 'Introduction to Node.js and Express for building APIs.',
      category_id: techId,
      tags: 'nodejs,express,backend',
      author_id: aliceId,
    },
    {
      title: 'Introduction to AI and Machine Learning',
      content: '<p>Artificial Intelligence and Machine Learning are transforming software. This post introduces key concepts: supervised learning, neural networks, and practical tools.</p>',
      summary: 'A beginner-friendly overview of AI and ML concepts.',
      category_id: aiId,
      tags: 'ai,machine-learning,intro',
      author_id: bobId,
    },
  ];

  for (const a of articles) {
    await conn.execute(
      `INSERT INTO articles (title, content, summary, category_id, tags, author_id)
       SELECT ?, ?, ?, ?, ?, ? FROM DUAL
       WHERE NOT EXISTS (SELECT 1 FROM articles WHERE title = ? LIMIT 1)`,
      [a.title, a.content, a.summary, a.category_id, a.tags, a.author_id, a.title]
    );
  }
  console.log('Sample articles seeded.');
}

/**
 * Main: run all seed steps and exit.
 */
async function main() {
  let conn;
  try {
    conn = await getConnection();
    await seedCategories(conn);
    await seedUsers(conn);
    await seedArticles(conn);
    console.log('Seed completed successfully.');
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exit(1);
  } finally {
    if (conn) await conn.end();
  }
}

main();
