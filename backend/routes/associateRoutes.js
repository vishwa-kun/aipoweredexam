const express = require('express');
const router = express.Router();
const {
  getMyProfile,
  updateMyProfile,
  addOrUpdateSkill,
  removeSkill,
  getSkillGap,
  getMyDashboard,
} = require('../controllers/associateController');
const { authenticate, authorize } = require('../middleware/auth');

router.get('/dashboard', authenticate, authorize('Associate'), getMyDashboard);
router.get('/profile', authenticate, authorize('Associate'), getMyProfile);
router.put('/profile', authenticate, authorize('Associate'), updateMyProfile);
router.post('/skills', authenticate, authorize('Associate'), addOrUpdateSkill);
router.delete('/skills/:skillId', authenticate, authorize('Associate'), removeSkill);
router.get('/skill-gap', authenticate, authorize('Associate'), getSkillGap);
router.get('/skill-gap/:associateId', authenticate, authorize('Admin', 'Trainer'), getSkillGap);

module.exports = router;
