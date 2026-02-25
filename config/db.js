/**
 * @file db.js
 * @description MySQL connection pool for the Knowledge Sharing Platform API.
 *              Uses environment variables; exports a promise-based pool for reuse.
 */

const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'knowledge_platform',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

module.exports = pool;
