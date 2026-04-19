const express = require('express');
const router = express.Router();

const logController = require('../controllers/log.controller');
const { authenticate } = require('../middleware/auth');

// GET /api/logs
// customer        → own logs only
// warehouse_manager → all logs
router.get('/', authenticate, logController.getLogs);

module.exports = router;
