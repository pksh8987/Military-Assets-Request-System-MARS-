const express = require('express');
const router = express.Router();
const userController = require('../controllers/usercontroller');
const { verifytoken, requireRole } = require('../middleware/auth');

// Admin-only routes
router.post('/',
  verifytoken,
  requireRole(['admin']),
  userController.createUser
);

router.get('/',
  verifytoken,
  requireRole(['admin']),
  userController.getAllUsers
  
);

// Soldier dashboard routes
router.get('/me',
  verifytoken,
  userController.getCurrentUser
);

router.get('/stats',
  verifytoken,
  requireRole(['soldier']),
  userController.getSoldierStats
);

module.exports = router;