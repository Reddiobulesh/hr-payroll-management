const jwt = require('jsonwebtoken');
const { User } = require('../models');
const { hasPermission, isSelfScoped } = require('../config/rbac');

const JWT_SECRET = process.env.JWT_SECRET || 'hr_payroll_super_secret_key_2026';

async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;

    if (!token) {
      return res.status(401).json({ message: 'Authentication required. Missing Bearer token.' });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(decoded.id).select('-passwordHash').lean();

    if (!user) {
      return res.status(401).json({ message: 'User account not found.' });
    }
    if (user.status !== 'Active') {
      return res.status(403).json({ message: `Account is ${user.status}. Contact an administrator.` });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired authentication token.' });
  }
}

function requirePermission(resource, action) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required.' });
    }

    if (!hasPermission(req.user.role, resource, action)) {
      return res.status(403).json({
        message: `Forbidden: Role "${req.user.role}" cannot perform "${action}" on "${resource}".`,
        resource,
        action,
        role: req.user.role,
      });
    }

    req.rbac = {
      resource,
      action,
      selfScoped: isSelfScoped(req.user.role, resource, action),
    };
    next();
  };
}

function requireRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required.' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: `Forbidden: Requires one of [${allowedRoles.join(', ')}].`,
      });
    }
    next();
  };
}

module.exports = {
  JWT_SECRET,
  authenticate,
  requirePermission,
  requireRoles,
};
