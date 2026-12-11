const { AppError } = require('../utils/AppError');
const { requireWholeNumber } = require('../validators/eventValidator');

/**
 * Domain service for ticket bookings and cancellations.
 * Executes critical state transitions inside repository transactions
 * (backed by PostgreSQL SELECT ... FOR UPDATE row locking) to prevent
 * race conditions and overselling under concurrent requests.
 */
function createBookingService({ bookingRepository }) {
  async function bookTickets({ userId, eventId, tickets }) {
    const ticketCount = requireWholeNumber(tickets, 'Tickets', 1);

    return bookingRepository.runInTransaction(async (tx) => {
      const event = await tx.findEventByIdForUpdate(eventId);
      if (!event) {
        throw new AppError('Event not found', 404);
      }

      if (new Date(event.dateTime) <= new Date()) {
        throw new AppError('Cannot book tickets for a past event', 400);
      }

      if (ticketCount > event.seatsAvailable) {
        throw new AppError('Not enough seats available', 409);
      }

      await tx.decrementEventSeats(event.id, ticketCount);

      const totalPrice = Math.round(Number(event.ticketPrice) * ticketCount * 100) / 100;

      return tx.createBooking({
        userId,
        eventId: event.id,
        tickets: ticketCount,
        totalPrice,
        status: 'confirmed',
      });
    });
  }

  async function getMyBookings(userId) {
    return bookingRepository.findBookingsByUserId(userId);
  }

  async function cancelBooking({ userId, bookingId }) {
    return bookingRepository.runInTransaction(async (tx) => {
      const booking = await tx.findBookingByIdForUpdate(bookingId);
      if (!booking) {
        throw new AppError('Booking not found', 404);
      }

      if (booking.userId !== userId) {
        throw new AppError('You can only cancel your own bookings', 403);
      }

      if (booking.status === 'cancelled') {
        throw new AppError('Booking is already cancelled', 409);
      }

      if (new Date(booking.eventDateTime) <= new Date()) {
        throw new AppError('Cannot cancel booking after the event has started', 400);
      }

      const updatedBooking = await tx.markBookingCancelled(booking.id);
      await tx.incrementEventSeats(booking.eventId, booking.tickets);

      return updatedBooking;
    });
  }

  return {
    bookTickets,
    getMyBookings,
    cancelBooking,
  };
}

module.exports = { createBookingService };
