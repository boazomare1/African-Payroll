const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Authentication middleware
 */
const authenticate = async (req, res, next) => {
  try {
    // Get token from header
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. No token provided.'
      });
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Check if user still exists
    const user = await User.findById(decoded.id).select('-password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User no longer exists.'
      });
    }

    // Check if user is active
    if (!user.isActive) {
      return res.status(401).json({
        success: false,
        message: 'User account is deactivated.'
      });
    }

    // Check if user is locked
    if (user.isAccountLocked()) {
      return res.status(401).json({
        success: false,
        message: 'User account is locked. Please try again later.'
      });
    }

    // Check if password was changed after token was issued
    if (user.changedPasswordAfter(decoded.iat)) {
      return res.status(401).json({
        success: false,
        message: 'User recently changed password. Please log in again.'
      });
    }

    // Add user to request object
    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        message: 'Invalid token.'
      });
    }
    
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Token expired. Please log in again.'
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Authentication error.'
    });
  }
};

/**
 * Authorization middleware
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.'
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Insufficient permissions.'
      });
    }

    next();
  };
};

/**
 * Permission-based authorization middleware
 */
const checkPermission = (module, action) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.'
      });
    }

    if (!req.user.hasPermission(module, action)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Insufficient permissions for ${action} on ${module}.`
      });
    }

    next();
  };
};

/**
 * Department access middleware
 */
const checkDepartmentAccess = (departmentField = 'department') => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.'
      });
    }

    // Super admin and users with access to all departments can proceed
    if (req.user.role === 'super-admin' || req.user.canAccessAllDepartments) {
      return next();
    }

    // Get department from request (could be from body, params, or query)
    const department = req.body[departmentField] || req.params[departmentField] || req.query[departmentField];
    
    if (!department) {
      return res.status(400).json({
        success: false,
        message: 'Department information required.'
      });
    }

    if (!req.user.canAccessDepartment(department)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Insufficient department permissions.'
      });
    }

    next();
  };
};

/**
 * Rate limiting middleware for authentication endpoints
 */
const authRateLimit = {
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // limit each IP to 5 requests per windowMs
  message: {
    success: false,
    message: 'Too many authentication attempts. Please try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false
};

/**
 * Session validation middleware
 */
const validateSession = async (req, res, next) => {
  try {
    if (!req.user) {
      return next();
    }

    // Check if user has active sessions
    if (req.user.activeSessions && req.user.activeSessions.length > 0) {
      const currentSession = req.user.activeSessions.find(session => 
        session.sessionId === req.headers['x-session-id']
      );

      if (currentSession) {
        // Update last activity
        currentSession.lastActivity = new Date();
        await req.user.save();
      }
    }

    next();
  } catch (error) {
    next();
  }
};

module.exports = {
  authenticate,
  authorize,
  checkPermission,
  checkDepartmentAccess,
  authRateLimit,
  validateSession
}; 