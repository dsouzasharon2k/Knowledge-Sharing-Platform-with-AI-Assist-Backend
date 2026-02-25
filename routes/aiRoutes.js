/**
 * @file aiRoutes.js
 * @description AI API routes: /improve, /summarize, /suggest-tags.
 */

const express = require('express');
const aiController = require('../controllers/aiController');

const router = express.Router();

router.post('/improve', aiController.improve);
router.post('/summarize', aiController.summarize);
router.post('/suggest-tags', aiController.suggestTags);

module.exports = router;
