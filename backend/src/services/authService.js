const { AppError } = require('../utils/AppError');
const { hashPassword, verifyPassword } = require('../utils/password');
const { signToken } = require('../utils/jwt');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function sanitizeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

function buildAuthResponse(user) {
  const sanitized = sanitizeUser(user);
  const token = signToken({
    userId: sanitized.id,
    email: sanitized.email,
    role: sanitized.role,
  });
  return { user: sanitized, token };
}

/**
 * Factory creating the auth domain service with an injected userRepository.
 * Keeping repository access abstracted makes business logic easy to unit test.
 */
function createAuthService({ userRepository }) {
  async function register({ name, email, password }) {
    const trimmedName = typeof name === 'string' ? name.trim() : '';
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

    if (!trimmedName) {
      throw new AppError('Name is required', 400);
    }
    if (!EMAIL_REGEX.test(normalizedEmail)) {
      throw new AppError('Valid email is required', 400);
    }
    if (typeof password !== 'string' || password.length < 6) {
      throw new AppError('Password must be at least 6 characters long', 400);
    }

    const existingUser = await userRepository.findByEmail(normalizedEmail);
    if (existingUser) {
      throw new AppError('Email is already registered', 409);
    }

    const passwordHash = await hashPassword(password);
    const createdUser = await userRepository.createUser({
      name: trimmedName,
      email: normalizedEmail,
      passwordHash,
      role: 'user',
    });

    return buildAuthResponse(createdUser);
  }

  async function login({ email, password }) {
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

    if (!normalizedEmail || typeof password !== 'string' || !password) {
      throw new AppError('Email and password are required', 400);
    }

    const user = await userRepository.findByEmail(normalizedEmail);
    if (!user) {
      throw new AppError('Invalid email or password', 401);
    }

    const passwordMatches = await verifyPassword(password, user.password_hash);
    if (!passwordMatches) {
      throw new AppError('Invalid email or password', 401);
    }

    
    return buildAuthResponse(user);
  }

  return {
    register,
    login,
  };
}

module.exports = { createAuthService };
