const express = require('express');
const router = express.Router();
const {
  getAllAccounts,
  getAccountById,
  createAccount,
  updateAccount,
  deleteAccount,
  addAccountSkill,
  updateAccountSkill,
  deleteAccountSkill,
} = require('../controllers/accountController');
const { authenticate, authorize } = require('../middleware/auth');

// Publicly readable active accounts for registration dropdown, or authenticated for full list
router.get('/', getAllAccounts);
router.get('/:id', authenticate, getAccountById);

// Admin only mutations
router.post('/', authenticate, authorize('Admin'), createAccount);
router.put('/:id', authenticate, authorize('Admin'), updateAccount);
router.delete('/:id', authenticate, authorize('Admin'), deleteAccount);

router.post('/:id/skills', authenticate, authorize('Admin'), addAccountSkill);
router.put('/:id/skills/:skillId', authenticate, authorize('Admin'), updateAccountSkill);
router.delete('/:id/skills/:skillId', authenticate, authorize('Admin'), deleteAccountSkill);

module.exports = router;
