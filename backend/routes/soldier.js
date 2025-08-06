const express = require('express');
const router = express.Router();
const soldierController = require('../controllers/soldierController');
const { verifytoken, requireRole } = require('../middleware/auth');

// @route   GET /api/soldier/profile
// @desc    Get soldier profile
// @access  Private/Soldier
router.get('/profile',
  verifytoken,
  requireRole(['soldier']),
  soldierController.getSoldierProfile
);

// @route   PUT /api/soldier/profile
// @desc    Update soldier profile
// @access  Private/Soldier
router.put('/profile',
  verifytoken,
  requireRole(['soldier']),
  soldierController.updateSoldierProfile
);

// @route   GET /api/soldier/requests
// @desc    Get soldier's requests
// @access  Private/Soldier
router.get('/requests',
  verifytoken,
  requireRole(['soldier']),
  soldierController.getSoldierRequests
);

// @route   POST /api/soldier/requests
// @desc    Create new request
// @access  Private/Soldier
router.post('/requests',
  verifytoken,
  requireRole(['soldier']),
  soldierController.createRequest
);

// @route   GET /api/soldier/stats
// @desc    Get soldier's request statistics
// @access  Private/Soldier
router.get('/stats',
  verifytoken,
  requireRole(['soldier']),
  soldierController.getRequestStats
);

module.exports = router;