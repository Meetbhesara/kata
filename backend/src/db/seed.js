require('dotenv').config();
const { createUserRepository } = require('../repositories/userRepository');
const { hashPassword } = require('../utils/password');
const { closePool } = require('./pool');

/**
 * Creates the default admin user if an account with the target email
 * does not already exist. Safe to run multiple times (idempotent).
 */
async function seedAdmin({
  userRepository = createUserRepository(),
  name = process.env.ADMIN_NAME || 'System Admin',
  email = process.env.ADMIN_EMAIL || 'admin@eventhub.local',
  password = process.env.ADMIN_PASSWORD || 'Admin@123',
} = {}) {
  const normalizedEmail = email.trim().toLowerCase();
  const existing = await userRepository.findByEmail(normalizedEmail);

  if (existing) {
    return { created: false, user: existing };
  }

  const passwordHash = await hashPassword(password);
  const user = await userRepository.createUser({
    name: name.trim(),
    email: normalizedEmail,
    passwordHash,
    role: 'admin',
  });

  return { created: true, user };
}

if (require.main === module) {
  seedAdmin()
    .then(async ({ created, user }) => {
      if (created) {
        console.log(`Admin user created: ${user.email}`);
      } else {
        console.log(`Admin user already exists: ${user.email}`);
      }
      await closePool();
    })
    .catch(async (err) => {
      console.error('Admin seed failed:', err.message || err.code || err);
      if (Array.isArray(err.errors)) {
        err.errors.forEach((inner) => console.error(' - Detail:', inner.message || inner.code || inner));
      }
      await closePool();
      process.exit(1);
    });
}

module.exports = { seedAdmin };
