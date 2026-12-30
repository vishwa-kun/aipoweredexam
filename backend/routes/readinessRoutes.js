const express = require('express');
const router = express.Router();
const {
  getReadinessReports,
  getAssociateReadinessReport,
} = require('../controllers/readinessController');
const { authenticate, authorize } = require('../middleware/auth');

router.get('/', authenticate, getReadinessReports);
router.get('/:associateId', authenticate, authorize('Admin', 'Trainer', 'Associate'), getAssociateReadinessReport);

module.exports = router;
