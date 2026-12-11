const express = require('express');
const { authenticate } = require('../middleware/authMiddleware');

/**
 * Creates the Express router for /api/bookings endpoints.
 */
function createBookingRouter(bookingController) {
  const router = express.Router();

  router.use(authenticate);

  router.get('/me', bookingController.getMyBookings);
  router.post('/:id/cancel', bookingController.cancel);

  return router;
}

module.exports = { createBookingRouter };
