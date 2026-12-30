const express = require('express');
const router = express.Router();
const { getDashboardStats, getAllAssociates } = require('../controllers/adminController');
const { authenticate, authorize } = require('../middleware/auth');

router.get('/dashboard', authenticate, authorize('Admin'), getDashboardStats);
router.get('/associates', authenticate, authorize('Admin', 'Trainer'), getAllAssociates);

module.exports = router;
