const User = require("../model/userSchema");
const jwt = require("jsonwebtoken");

// Verify JWT Cookie & Attach User
const verifyUserAuth = async (req, res, next) => {
  try {
    const token = req.cookies?.token;
    if (!token) {
      return res.status(401).json({ error: "User not logged in" });
    }

    var decoded = jwt.verify(token, process.env.JWT_SECRET);
    const { id } = decoded;

    const user = await User.findById(id);
    if (!user) {
      return res.send("User not found");
    }
    req.user = user;

    next();
  } catch (err) {
    res.status(500).send("Error: " + err.message);
  }
};

// Role-Based Access Guard
const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Access denied: insufficient permissions.",
      });
    }
    next();
  };
};

module.exports = { verifyUserAuth, authorizeRoles };
