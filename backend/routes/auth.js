const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/user');
const { verifytoken } = require('../middleware/auth');

// Register route - Admin only
router.post('/register', verifytoken, async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ msg: 'Only admins can create users.' });
  }
  const { name, email, password, role } = req.body;

  if (!name || !email || !password || !role) { 
    return res.status(400).json({ msg: 'Please provide all required fields.' });
  }

  const existingUser = await User.findOne({ email: email.toLowerCase() });
  if (existingUser) return res.status(400).json({ msg: 'Email already in use.' });

  const newUser = new User({
    name,
    email: email.toLowerCase(),
    password,
    role
  });

  await newUser.save();
  res.status(201).json({ msg: 'User registered successfully.' });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  try {
    // Check if user exists
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(400).json({ message: 'Invalid email or password.' });
    }

    // Validate password
    const isMatch = await bcrypt.compare(password, user.password);
  
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid email or password.' });
    }

    // Create JWT payload
    const payload = {
      user: {
        id: user._id,
        role: user.role,
      },
    };

    // Sign token
    const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '1h' });

    // Return token and user data
    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    console.error(err.message);
    return res.status(500).json({ message: "Server error" });

  }
});

// New validation endpoint
router.get('/validate', verifytoken, async (req, res) => {
  try {
    // The verifytoken middleware already verified the token
    // Now we just need to fetch the full user details
    const user = await User.findById(req.user._id).select('-password');
    
    if (!user) {
      return res.status(404).json({ msg: 'User not found' });
    }

    res.json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
      isValid: true
    });
  } catch (err) {
    console.error(err.message);
    return res.status(500).json({ message: "Server error" });

  }
});

module.exports = router;