const User = require('../models/user');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

exports.registerUser = async (req, res) => {
  const { name, email, password, role, assignedBase } = req.body;

  try {
    const existingUser = await User.findOne({ email });
    if (existingUser) return res.status(400).json({ msg: "User already exists" });


    const newUser = new User({
      name,
      email,
      password,
      role,
      assignedBase
    });

    await newUser.save();
    res.status(201).json({ msg: "User registered successfully" });

  } catch (err) {
    res.status(500).json({ msg: "Server error", error: err.message });
  }
};

exports.loginUser = async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await User.findOne({ email }).populate('assignedBase');
    if (!user) return res.status(400).json({ msg: "Invalid credentials" });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ msg: "Invalid credentials" });

    const token = jwt.sign({ id: user._id, name: user.name, email: user.email, role: user.role }, process.env.JWT_SECRET, {
      expiresIn: '1d'
    });

    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        role: user.role,
        base: user.assignedBase,
        email: user.email
      }
    });
    exports.verifytoken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, msg: "Invalid authorization header format" });
  }

  const token = authHeader.split(' ')[1];
  
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Handle both current and legacy token formats
    const userData = decoded.user || decoded;
    
    // Normalize user object structure
    req.user = {
      _id: userData._id || userData.id,  // Accepts both _id and id
      name: userData.name,
      email: userData.email,
      role: userData.role
    };

    // Validate minimum required fields
    if (!req.user._id || !req.user.role) {
      throw new Error("Token missing required user fields");
    }

    next();
  } catch (err) {
    return res.status(401).json({ 
      success: false,
      msg: "Authentication failed",
      error: err.message,
      solution: "Ensure your token contains _id, name, and role fields"
    });
  }
};

exports.requireRole = (allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ msg: "User not authenticated" });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        msg: `Role ${req.user.role} not authorized`,
        requiredRoles: allowedRoles
      });
    }
    next();
  };
};
const generateAuthToken = (user) => {
  return jwt.sign(
    {
      user: {  // Standardized payload structure
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    },
    process.env.JWT_SECRET,
    { expiresIn: '1d' }
  );
};
    // Login route
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ msg: "Invalid credentials" });
    }

    res.json({
      token: generateAuthToken(user),
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (err) {
    res.status(500).json({ msg: "Server error" });
  }
});

  } catch (err) {
    res.status(500).json({ msg: "Server error", error: err.message });
  }
};
