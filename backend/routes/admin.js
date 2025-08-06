const express = require('express');
const router = express.Router();
const { verifytoken } = require('../middleware/auth');
const Base = require('../models/base');
const InventoryItem = require('../models/InventoryItem');
const User = require('../models/user');
const Request = require('../models/Request');

// Admin Stats API
router.get('/stats', verifytoken, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).send("Access denied");

  try {
    const [totalBases, totalInventory, totalSoldiers, totalOfficers, totalRequests] = await Promise.all([
      Base.countDocuments(),
      InventoryItem.countDocuments(),
      User.countDocuments({ role: 'soldier' }),
      User.countDocuments({ role: 'officer' }),
      Request.countDocuments()
    ]);

    res.json({ totalBases, totalInventory, totalSoldiers, totalOfficers, totalRequests });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: 'Server error' });
  }
});

module.exports = router;
