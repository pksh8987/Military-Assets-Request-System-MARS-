const User = require('../models/user');
const Request = require('../models/Request');
const mongoose = require('mongoose');

// @desc    Get soldier profile
// @route   GET /api/soldier/profile
// @access  Private/Soldier
exports.getSoldierProfile = async (req, res) => {
  try {
    const soldier = await User.findById(req.user._id)
      .select('-password -__v')
      .lean();

    if (!soldier) {
      return res.status(404).json({
        success: false,
        message: 'Soldier not found'
      });
    }

    res.json({
      success: true,
      profile: soldier
    });
  } catch (error) {
    console.error('Error fetching soldier profile:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Update soldier profile
// @route   PUT /api/soldier/profile
// @access  Private/Soldier
exports.updateSoldierProfile = async (req, res) => {
  try {
    const { name, email, base } = req.body;
    const updates = {};

    if (name) updates.name = name;
    if (email) updates.email = email;
    if (base) updates.base = base;

    const updatedSoldier = await User.findByIdAndUpdate(
      req.user._id,
      updates,
      { new: true, runValidators: true }
    ).select('-password -__v');

    res.json({
      success: true,
      message: 'Profile updated successfully',
      profile: updatedSoldier
    });
  } catch (error) {
    console.error('Error updating soldier profile:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update profile',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Get soldier's requests
// @route   GET /api/soldier/requests
// @access  Private/Soldier
exports.getSoldierRequests = async (req, res) => {
  try {
    const requests = await Request.find({ soldier: req.user._id })
      .populate('item', 'name description')
      .sort({ createdAt: -1 })
      .lean();

    res.json({
      success: true,
      count: requests.length,
      requests
    });
  } catch (error) {
    console.error('Error fetching soldier requests:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch requests'
    });
  }
};

// @desc    Create new request
// @route   POST /api/soldier/requests
// @access  Private/Soldier
exports.createRequest = async (req, res) => {
  try {
    const { item, quantity, reason } = req.body;

    // Validation
    if (!item || !quantity) {
      return res.status(400).json({
        success: false,
        message: 'Item and quantity are required'
      });
    }

    const newRequest = new Request({
      soldier: req.user._id,
      soldierName: req.user.name,
      item,
      quantity,
      reason,
      status: 'pending'
    });

    await newRequest.save();

    res.status(201).json({
      success: true,
      message: 'Request created successfully',
      request: newRequest
    });
  } catch (error) {
    console.error('Error creating request:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create request'
    });
  }
};

// @desc    Get request statistics
// @route   GET /api/soldier/stats
// @access  Private/Soldier
exports.getRequestStats = async (req, res) => {
  try {
    const stats = await Request.aggregate([
      { $match: { soldier: new mongoose.Types.ObjectId(req.user._id) } },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          Approved: { $sum: { $cond: [{ $eq: ["$status", "Approved"] }, 1, 0] } },
          Pending: { $sum: { $cond: [{ $eq: ["$status", "Pending"] }, 1, 0] } },
          Rejected: { $sum: { $cond: [{ $eq: ["$status", "Rejected"] }, 1, 0] } }
        }
      }
    ]);

    const result = stats[0] || { total: 0, Approved: 0, Pending: 0, Rejected: 0 };
    
    res.json({
      success: true,
      stats: result
    });
  } catch (error) {
    console.error('Error fetching request stats:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch statistics'
    });
  }
};