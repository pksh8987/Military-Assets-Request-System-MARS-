const jwt = require('jsonwebtoken');
const User = require('../models/user'); // Import User model

exports.verifytoken = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, msg: "Invalid authorization header format" });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const userData = decoded.user || decoded;

    // ✅ Fetch full user details including base info
    const user = await User.findById(userData._id || userData.id).populate('base', 'name location');
    if (!user) {
      return res.status(404).json({ success: false, msg: "User not found in database" });
    }

    // ✅ Attach full user object (with base) to req.user
    req.user = {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      base: user.base?._id,         // for filtering
      baseInfo: user.base || null   // optional: use baseInfo.name or baseInfo.location
    };

    next();
  } catch (err) {
    return res.status(401).json({ 
      success: false,
      msg: "Authentication failed",
      error: err.message,
      solution: "Ensure your token is valid and user exists"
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
