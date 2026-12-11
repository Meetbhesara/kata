const express = require('express');
const cors = require('cors');
const { createUserRepository } = require('./repositories/userRepository');
const { createAuthService } = require('./services/authService');
const { createAuthController } = require('./controllers/authController');
const { createAuthRouter } = require('./routes/authRoutes');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

/**
 * Creates and configures the Express application instance.
 * Accepts optional dependency overrides so unit tests can inject
 * in-memory repositories while production uses PostgreSQL.
 */
function createApp(deps = {}) {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get('/api/health', (req, res) => {
    res.status(200).json({
      status: 'ok',
      service: 'event-ticket-booking-api',
    });
  });

  const userRepository = deps.userRepository || createUserRepository();
  const authService = deps.authService || createAuthService({ userRepository });
  const authController = createAuthController(authService);

  app.use('/api/auth', createAuthRouter(authController));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
