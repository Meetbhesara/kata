const express = require('express');
const { authenticate, authorizeAdmin } = require('../middleware/authMiddleware');

/**
 * Creates the Express router for /api/events endpoints.
 * Note: /search is registered before /:id so Express does not treat "search" as an ID.
 */
function createEventRouter(eventController, bookingController) {
  const router = express.Router();

  router.use(authenticate);

  router.get('/', eventController.listUpcoming);
  router.get('/search', eventController.search);

  router.post('/', authorizeAdmin, eventController.create);
  router.put('/:id', authorizeAdmin, eventController.update);
  router.delete('/:id', authorizeAdmin, eventController.remove);
  router.post('/:id/add-seats', authorizeAdmin, eventController.addSeats);

  if (bookingController) {
    router.post('/:id/book', bookingController.book);
  }

  return router;
}

module.exports = { createEventRouter };
