const { createBookingService } = require('../../src/services/bookingService');

describe('bookingService', () => {
  const futureDate = '2027-08-15T18:00:00.000Z';
  const pastDate = '2020-01-10T18:00:00.000Z';

  function createMockBookingRepo(overrides = {}) {
    const tx = {
      findEventByIdForUpdate: jest.fn().mockResolvedValue({
        id: 1,
        eventCode: 'EVT-1',
        name: 'Rock Show',
        dateTime: futureDate,
        ticketPrice: 50,
        seatsAvailable: 10,
      }),
      decrementEventSeats: jest.fn().mockResolvedValue({ id: 1, seatsAvailable: 8 }),
      createBooking: jest.fn().mockImplementation(async (data) => ({
        id: 100,
        bookedAt: '2026-12-11T10:00:00.000Z',
        ...data,
      })),
      findBookingByIdForUpdate: jest.fn(),
      markBookingCancelled: jest.fn(),
      incrementEventSeats: jest.fn(),
      ...overrides.tx,
    };

    return {
      runInTransaction: jest.fn(async (work) => work(tx)),
      findBookingsByUserId: jest.fn().mockResolvedValue([]),
      tx,
      ...overrides.repo,
    };
  }

  describe('bookTickets', () => {
    it('books valid tickets, snapshots totalPrice, and decrements seats inside a transaction', async () => {
      const repo = createMockBookingRepo();
      const service = createBookingService({ bookingRepository: repo });

      const booking = await service.bookTickets({
        userId: 7,
        eventId: 1,
        tickets: 2,
      });

      expect(repo.runInTransaction).toHaveBeenCalledTimes(1);
      expect(repo.tx.findEventByIdForUpdate).toHaveBeenCalledWith(1);
      expect(repo.tx.decrementEventSeats).toHaveBeenCalledWith(1, 2);
      expect(repo.tx.createBooking).toHaveBeenCalledWith({
        userId: 7,
        eventId: 1,
        tickets: 2,
        totalPrice: 100,
        status: 'confirmed',
      });
      expect(booking.status).toBe('confirmed');
      expect(booking.totalPrice).toBe(100);
    });

    it('rejects non-integer, zero, or negative ticket counts with 400', async () => {
      const repo = createMockBookingRepo();
      const service = createBookingService({ bookingRepository: repo });

      await expect(
        service.bookTickets({ userId: 7, eventId: 1, tickets: 0 })
      ).rejects.toMatchObject({ statusCode: 400 });

      await expect(
        service.bookTickets({ userId: 7, eventId: 1, tickets: -2 })
      ).rejects.toMatchObject({ statusCode: 400 });

      await expect(
        service.bookTickets({ userId: 7, eventId: 1, tickets: 1.5 })
      ).rejects.toMatchObject({ statusCode: 400 });

      expect(repo.runInTransaction).not.toHaveBeenCalled();
    });

    it('rejects booking when event does not exist (404)', async () => {
      const repo = createMockBookingRepo({
        tx: { findEventByIdForUpdate: jest.fn().mockResolvedValue(null) },
      });
      const service = createBookingService({ bookingRepository: repo });

      await expect(
        service.bookTickets({ userId: 7, eventId: 999, tickets: 1 })
      ).rejects.toMatchObject({ statusCode: 404 });
    });

    it('rejects booking for a past event without changing seats', async () => {
      const repo = createMockBookingRepo({
        tx: {
          findEventByIdForUpdate: jest.fn().mockResolvedValue({
            id: 1,
            dateTime: pastDate,
            ticketPrice: 50,
            seatsAvailable: 10,
          }),
        },
      });
      const service = createBookingService({ bookingRepository: repo });

      await expect(
        service.bookTickets({ userId: 7, eventId: 1, tickets: 1 })
      ).rejects.toMatchObject({
        statusCode: 400,
        message: 'Cannot book tickets for a past event',
      });
      expect(repo.tx.decrementEventSeats).not.toHaveBeenCalled();
    });

    it('rejects booking when requested tickets exceed available seats (409)', async () => {
      const repo = createMockBookingRepo({
        tx: {
          findEventByIdForUpdate: jest.fn().mockResolvedValue({
            id: 1,
            dateTime: futureDate,
            ticketPrice: 50,
            seatsAvailable: 3,
          }),
        },
      });
      const service = createBookingService({ bookingRepository: repo });

      await expect(
        service.bookTickets({ userId: 7, eventId: 1, tickets: 4 })
      ).rejects.toMatchObject({
        statusCode: 409,
        message: 'Not enough seats available',
      });
      expect(repo.tx.decrementEventSeats).not.toHaveBeenCalled();
    });
  });

  describe('getMyBookings', () => {
    it('returns bookings belonging to the logged-in user', async () => {
      const sample = [{ id: 10, userId: 7, tickets: 2, status: 'confirmed' }];
      const repo = createMockBookingRepo({
        repo: { findBookingsByUserId: jest.fn().mockResolvedValue(sample) },
      });
      const service = createBookingService({ bookingRepository: repo });

      const result = await service.getMyBookings(7);

      expect(repo.findBookingsByUserId).toHaveBeenCalledWith(7);
      expect(result).toEqual(sample);
    });
  });

  describe('cancelBooking', () => {
    it('cancels a confirmed future booking owned by the user and returns seats', async () => {
      const repo = createMockBookingRepo({
        tx: {
          findBookingByIdForUpdate: jest.fn().mockResolvedValue({
            id: 100,
            userId: 7,
            eventId: 1,
            tickets: 3,
            status: 'confirmed',
            eventDateTime: futureDate,
          }),
          markBookingCancelled: jest.fn().mockResolvedValue({
            id: 100,
            userId: 7,
            eventId: 1,
            tickets: 3,
            status: 'cancelled',
          }),
        },
      });
      const service = createBookingService({ bookingRepository: repo });

      const cancelled = await service.cancelBooking({ userId: 7, bookingId: 100 });

      expect(repo.tx.findBookingByIdForUpdate).toHaveBeenCalledWith(100);
      expect(repo.tx.markBookingCancelled).toHaveBeenCalledWith(100);
      expect(repo.tx.incrementEventSeats).toHaveBeenCalledWith(1, 3);
      expect(cancelled.status).toBe('cancelled');
    });

    it('rejects cancellation by another user with 403 Forbidden', async () => {
      const repo = createMockBookingRepo({
        tx: {
          findBookingByIdForUpdate: jest.fn().mockResolvedValue({
            id: 100,
            userId: 7,
            eventId: 1,
            tickets: 2,
            status: 'confirmed',
            eventDateTime: futureDate,
          }),
        },
      });
      const service = createBookingService({ bookingRepository: repo });

      await expect(
        service.cancelBooking({ userId: 99, bookingId: 100 })
      ).rejects.toMatchObject({ statusCode: 403 });
      expect(repo.tx.markBookingCancelled).not.toHaveBeenCalled();
    });

    it('rejects cancelling an already cancelled booking with 409', async () => {
      const repo = createMockBookingRepo({
        tx: {
          findBookingByIdForUpdate: jest.fn().mockResolvedValue({
            id: 100,
            userId: 7,
            eventId: 1,
            tickets: 2,
            status: 'cancelled',
            eventDateTime: futureDate,
          }),
        },
      });
      const service = createBookingService({ bookingRepository: repo });

      await expect(
        service.cancelBooking({ userId: 7, bookingId: 100 })
      ).rejects.toMatchObject({
        statusCode: 409,
        message: 'Booking is already cancelled',
      });
    });

    it('rejects cancelling after the event has already started', async () => {
      const repo = createMockBookingRepo({
        tx: {
          findBookingByIdForUpdate: jest.fn().mockResolvedValue({
            id: 100,
            userId: 7,
            eventId: 1,
            tickets: 2,
            status: 'confirmed',
            eventDateTime: pastDate,
          }),
        },
      });
      const service = createBookingService({ bookingRepository: repo });

      await expect(
        service.cancelBooking({ userId: 7, bookingId: 100 })
      ).rejects.toMatchObject({
        statusCode: 400,
        message: 'Cannot cancel booking after the event has started',
      });
    });
  });
});
