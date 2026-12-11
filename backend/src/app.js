const express = require('express');
const cors = require('cors');
const { createUserRepository } = require('./repositories/userRepository');
const { createEventRepository } = require('./repositories/eventRepository');
const { createBookingRepository } = require('./repositories/bookingRepository');
const { createAuthService } = require('./services/authService');
const { createEventService } = require('./services/eventService');
const { createBookingService } = require('./services/bookingService');
const { createAuthController } = require('./controllers/authController');
const { createEventController } = require('./controllers/eventController');
const { createBookingController } = require('./controllers/bookingController');
const { createAuthRouter } = require('./routes/authRoutes');
const { createEventRouter } = require('./routes/eventRoutes');
const { createBookingRouter } = require('./routes/bookingRoutes');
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

  const bookingRepository = deps.bookingRepository || createBookingRepository();
  const bookingService = deps.bookingService || createBookingService({ bookingRepository });
  const bookingController = createBookingController(bookingService);

  app.use('/api/auth', createAuthRouter(authController));
  app.use('/api/events', createEventRouter(eventController, bookingController));
  app.use('/api/bookings', createBookingRouter(bookingController));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
