const express = require('express');
const cors = require('cors');
const { createUserRepository } = require('./repositories/userRepository');
const { createEventRepository } = require('./repositories/eventRepository');
const { createAuthService } = require('./services/authService');
const { createEventService } = require('./services/eventService');
const { createAuthController } = require('./controllers/authController');
const { createEventController } = require('./controllers/eventController');
const { createAuthRouter } = require('./routes/authRoutes');
const { createEventRouter } = require('./routes/eventRoutes');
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

  const eventRepository = deps.eventRepository || createEventRepository();
  const eventService = deps.eventService || createEventService({ eventRepository });
  const eventController = createEventController(eventService);

  app.use('/api/auth', createAuthRouter(authController));
  app.use('/api/events', createEventRouter(eventController));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
