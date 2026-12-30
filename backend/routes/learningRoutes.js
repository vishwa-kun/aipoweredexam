const express = require('express');
const router = express.Router();
const {
  getLearningResources,
  toggleProgress,
  createResource,
  updateResource,
  deleteResource,
} = require('../controllers/learningController');
const { authenticate, authorize } = require('../middleware/auth');

router.get('/', authenticate, getLearningResources);
router.post('/:resourceId/progress', authenticate, authorize('Associate'), toggleProgress);
router.post('/', authenticate, authorize('Admin'), createResource);
router.put('/:id', authenticate, authorize('Admin'), updateResource);
router.delete('/:id', authenticate, authorize('Admin'), deleteResource);

module.exports = router;
