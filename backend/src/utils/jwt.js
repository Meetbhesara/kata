const jwt = require('jsonwebtoken');
const { AppError } = require('./AppError');

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is not configured.');
  }
  return secret;
}

/**
 * Signs a JWT containing the authenticated user's identity and role.
 */
function signToken(payload) {
  const expiresIn = process.env.JWT_EXPIRES_IN || '1d';
  return jwt.sign(payload, getJwtSecret(), { expiresIn });
}

/**
 * Verifies a JWT string and returns its decoded payload.
 * Throws a 401 AppError if verification fails.
 */
function verifyToken(token) {
  try {
    return jwt.verify(token, getJwtSecret());
  } catch {
    throw new AppError('Invalid or expired token', 401);
  }
}

module.exports = {
  signToken,
  verifyToken,
};
