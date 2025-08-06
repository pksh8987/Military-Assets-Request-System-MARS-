const User = require('../models/user');
const Request = require('../models/Request');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// @desc    Create a new user (Admin only)
// @route   POST /api/users
// @access  Private/Admin
const createUser = async (req, res) => {
  try {
    const { name, email, password, role, base } = req.body;

    // Check if user exists
    let user = await User.findOne({ email });
    if (user) {
      return res.status(400).json({ 
        success: false,
        msg: 'User already exists' 
      });
    }

    // Create new user
    user = new User({
      name,
      email,
      password,
      role,
      base
    });

    await user.save();

    res.status(201).json({
      success: true,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        base: user.base
      }
    });

  } catch (err) {
    console.error(err.message);
    res.status(500).json({
      success: false,
      msg: 'Server Error',
      error: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  }
};

// @desc    Get all users (Admin only)
// @route   GET /api/users
// @access  Private/Admin
const getAllUsers = async (req, res) => {
  try {
    const users = await User.find().populate('base', 'name location').select('-password');
    res.json({
      success: true,
      count: users.length,
      users
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({
      success: false,
      msg: 'Server Error'
    });
    
  }
};

// @desc    Get current user's data
// @route   GET /api/users/me
// @access  Private
const getCurrentUser = async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
  .populate('base', 'name location')
  .select('-password');
    if (!user) {
      return res.status(404).json({ 
        success: false, 
        msg: 'User not found' 
      });
    }
    res.json({ 
      success: true, 
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        base: user.base
      }
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ 
      success: false, 
      msg: 'Server Error',
      error: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  }
};

// @desc    Get request statistics for soldier
// @route   GET /api/users/stats
// @access  Private/Soldier
const getSoldierStats = async (req, res) => {
  try {
    const soldierId = new mongoose.Types.ObjectId(req.user._id);
    
    const stats = await Request.aggregate([
      { $match: { soldier: soldierId } },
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

    res.json({
      success: true,
      stats: stats[0] || { total: 0, Approved: 0, Pending: 0, Rejected: 0 }
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({
      success: false,
      msg: 'Failed to load stats',
      error: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  }
};

module.exports = {
  createUser,
  getAllUsers,
  getCurrentUser,
  getSoldierStats
};