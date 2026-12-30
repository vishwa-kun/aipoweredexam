const express = require('express');
const router = express.Router();
const {
  getAssessments,
  getAssessmentForAttempt,
  submitAssessment,
  getMyAttempts,
  createAssessment,
  updateAssessment,
  getQuestions,
  createQuestion,
  updateQuestion,
  deleteQuestion,
} = require('../controllers/assessmentController');
const { authenticate, authorize } = require('../middleware/auth');

router.get('/', authenticate, getAssessments);
router.get('/my-attempts', authenticate, authorize('Associate'), getMyAttempts);

// Question bank management (Admin) - placed before /:id to avoid conflict
router.get('/questions/all', authenticate, authorize('Admin'), getQuestions);
router.post('/questions', authenticate, authorize('Admin'), createQuestion);
router.put('/questions/:id', authenticate, authorize('Admin'), updateQuestion);
router.delete('/questions/:id', authenticate, authorize('Admin'), deleteQuestion);

router.post('/', authenticate, authorize('Admin'), createAssessment);
router.put('/:id', authenticate, authorize('Admin'), updateAssessment);

// Associate assessment taking
router.get('/:id/start', authenticate, authorize('Associate'), getAssessmentForAttempt);
router.post('/:id/submit', authenticate, authorize('Associate'), submitAssessment);

module.exports = router;
