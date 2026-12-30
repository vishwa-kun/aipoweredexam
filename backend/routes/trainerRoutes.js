const express = require('express');
const router = express.Router();
const { getTrainerDashboard } = require('../controllers/trainerController');
const { authenticate, authorize } = require('../middleware/auth');

router.get('/dashboard', authenticate, authorize('Trainer', 'Admin'), getTrainerDashboard);

module.exports = router;
