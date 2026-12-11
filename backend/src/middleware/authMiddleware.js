const { AppError } = require('../utils/AppError');
const { verifyToken } = require('../utils/jwt');

/**
 * Express middleware that verifies the Bearer JWT token in the Authorization header
 * and attaches the decoded user payload to req.user.
 */
function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AppError('Authentication required', 401));
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return next(new AppError('Authentication required', 401));
  }

  try {
    req.user = verifyToken(token);
    return next();
  } catch (err) {
    return next(err);
  }
}

/**
 * Express middleware that restricts access to users with the 'admin' role.
 * Must run after authenticate.
 */
function authorizeAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return next(new AppError('Admin access required', 403));
  }
  return next();
}

module.exports = {
  authenticate,
  authorizeAdmin,
};
