const { parsePositiveId } = require('../utils/parseId');

/**
 * Thin Express controller for booking endpoints.
 */
function createBookingController(bookingService) {
  async function book(req, res, next) {
    try {
      const eventId = parsePositiveId(req.params.id, 'event ID');
      const booking = await bookingService.bookTickets({
        userId: req.user.userId,
        eventId,
        tickets: req.body ? req.body.tickets : undefined,
      });
      res.status(201).json(booking);
    } catch (err) {
      next(err);
    }
  }

  async function getMyBookings(req, res, next) {
    try {
      const bookings = await bookingService.getMyBookings(req.user.userId);
      res.status(200).json({ bookings });
    } catch (err) {
      next(err);
    }
  }

  async function cancel(req, res, next) {
    try {
      const bookingId = parsePositiveId(req.params.id, 'booking ID');
      const booking = await bookingService.cancelBooking({
        userId: req.user.userId,
        bookingId,
      });
      res.status(200).json(booking);
    } catch (err) {
      next(err);
    }
  }

  return {
    book,
    getMyBookings,
    cancel,
  };
}

module.exports = { createBookingController };
