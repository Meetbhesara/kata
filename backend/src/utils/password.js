const bcrypt = require('bcryptjs');

function getSaltRounds() {
  return process.env.NODE_ENV === 'test' ? 4 : 10;
}

/**
 * Hashes a plain-text password using bcrypt.
 */
async function hashPassword(plainPassword) {
  return bcrypt.hash(plainPassword, getSaltRounds());
}

/**
 * Compares a plain-text password against a stored bcrypt hash.
 */
async function verifyPassword(plainPassword, passwordHash) {
  return bcrypt.compare(plainPassword, passwordHash);
}

module.exports = {
  hashPassword,
  verifyPassword,
};
