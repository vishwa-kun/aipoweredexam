const express = require('express');
const router = express.Router();
const {
  getInterviews,
  getInterviewDetails,
  createInterview,
  addInterviewQuestion,
  updateInterviewQuestion,
  deleteInterviewQuestion,
  submitInterviewEvaluation,
} = require('../controllers/interviewController');
const { authenticate, authorize } = require('../middleware/auth');

router.get('/', authenticate, getInterviews);
router.get('/:id', authenticate, getInterviewDetails);

router.post('/', authenticate, authorize('Trainer', 'Admin'), createInterview);
router.post('/:id/questions', authenticate, authorize('Trainer', 'Admin'), addInterviewQuestion);
router.put('/:id/questions/:questionId', authenticate, authorize('Trainer', 'Admin'), updateInterviewQuestion);
router.delete('/:id/questions/:questionId', authenticate, authorize('Trainer', 'Admin'), deleteInterviewQuestion);
router.post('/:id/evaluate', authenticate, authorize('Trainer', 'Admin'), submitInterviewEvaluation);

module.exports = router;
