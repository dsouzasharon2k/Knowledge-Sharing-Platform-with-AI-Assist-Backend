/**
 * @file seed.sql
 * @description Optional SQL-only seed: inserts default categories.
 *              For full seed (users + articles with real bcrypt hashes), run:
 *              node database/seed.js from the backend folder.
 */

-- --------------------------------------------------------
-- Seed categories (Tech, AI, Backend, Frontend, DevOps)
-- --------------------------------------------------------
INSERT INTO categories (name) VALUES
  ('Tech'),
  ('AI'),
  ('Backend'),
  ('Frontend'),
  ('DevOps')
ON DUPLICATE KEY UPDATE name = VALUES(name);
