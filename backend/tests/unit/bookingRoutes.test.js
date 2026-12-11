const request = require('supertest');
const { createApp } = require('../../src/app');
const { signToken } = require('../../src/utils/jwt');

describe('Bookings HTTP endpoints', () => {
  const originalSecret = process.env.JWT_SECRET;
  let aliceToken;
  let bobToken;

  beforeEach(() => {
    process.env.JWT_SECRET = 'booking-routes-test-secret';
    aliceToken = signToken({ userId: 10, email: 'alice@example.com', role: 'user' });
    bobToken = signToken({ userId: 20, email: 'bob@example.com', role: 'user' });
  });

  afterAll(() => {
    process.env.JWT_SECRET = originalSecret;
  });

  function createInMemoryRepos() {
    const events = [
      {
        id: 1,
        eventCode: 'CON-1',
        name: 'Summer Concert',
        venue: 'City Stadium',
        category: 'concert',
        dateTime: '2027-09-01T19:00:00.000Z',
        ticketPrice: 75,
        seatsAvailable: 5,
      },
      {
        id: 2,
        eventCode: 'PAST-1',
        name: 'Past Expo',
        venue: 'Old Hall',
        category: 'conference',
        dateTime: '2020-01-01T10:00:00.000Z',
        ticketPrice: 30,
        seatsAvailable: 20,
      },
    ];
    const bookings = [];
    let nextBookingId = 1;

    const eventRepository = {
      async findByEventCode(code) {
        return events.find((e) => e.eventCode === code) || null;
      },
      async findById(id) {
        return events.find((e) => e.id === Number(id)) || null;
      },
      async findUpcomingEvents(now) {
        return events.filter((e) => new Date(e.dateTime) > now);
      },
    };

    const bookingRepository = {
      async runInTransaction(work) {
        const tx = {
          async findEventByIdForUpdate(eventId) {
            return events.find((e) => e.id === Number(eventId)) || null;
          },
          async decrementEventSeats(eventId, tickets) {
            const ev = events.find((e) => e.id === Number(eventId));
            ev.seatsAvailable -= tickets;
            return ev;
          },
          async incrementEventSeats(eventId, tickets) {
            const ev = events.find((e) => e.id === Number(eventId));
            ev.seatsAvailable += tickets;
            return ev;
          },
          async createBooking({ userId, eventId, tickets, totalPrice, status }) {
            const booking = {
              id: nextBookingId++,
              userId,
              eventId,
              tickets,
              totalPrice,
              bookedAt: new Date().toISOString(),
              status,
            };
            bookings.push(booking);
            return booking;
          },
          async findBookingByIdForUpdate(bookingId) {
            const booking = bookings.find((b) => b.id === Number(bookingId));
            if (!booking) return null;
            const ev = events.find((e) => e.id === booking.eventId);
            return { ...booking, eventDateTime: ev.dateTime };
          },
          async markBookingCancelled(bookingId) {
            const booking = bookings.find((b) => b.id === Number(bookingId));
            booking.status = 'cancelled';
            return { ...booking };
          },
        };
        return work(tx);
      },
      async findBookingsByUserId(userId) {
        return bookings
          .filter((b) => b.userId === Number(userId))
          .map((b) => {
            const ev = events.find((e) => e.id === b.eventId);
            return {
              ...b,
              eventName: ev.name,
              eventCode: ev.eventCode,
              venue: ev.venue,
              eventDateTime: ev.dateTime,
            };
          });
      },
    };

    return { eventRepository, bookingRepository, events };
  }

  it('requires authentication for booking endpoints', async () => {
    const { eventRepository, bookingRepository } = createInMemoryRepos();
    const app = createApp({ eventRepository, bookingRepository });

    const bookRes = await request(app).post('/api/events/1/book').send({ tickets: 1 });
    expect(bookRes.status).toBe(401);

    const meRes = await request(app).get('/api/bookings/me');
    expect(meRes.status).toBe(401);
  });

  it('books tickets, reduces seats, lists my bookings, and cancels returning seats', async () => {
    const { eventRepository, bookingRepository, events } = createInMemoryRepos();
    const app = createApp({ eventRepository, bookingRepository });

    const bookRes = await request(app)
      .post('/api/events/1/book')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ tickets: 3 });

    expect(bookRes.status).toBe(201);
    expect(bookRes.body.tickets).toBe(3);
    expect(bookRes.body.totalPrice).toBe(225);
    expect(bookRes.body.status).toBe('confirmed');
    expect(events[0].seatsAvailable).toBe(2);

    const meRes = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${aliceToken}`);

    expect(meRes.status).toBe(200);
    expect(meRes.body.bookings).toHaveLength(1);
    expect(meRes.body.bookings[0].eventName).toBe('Summer Concert');

    // Another user cannot cancel Alice's booking
    const forbiddenCancel = await request(app)
      .post(`/api/bookings/${bookRes.body.id}/cancel`)
      .set('Authorization', `Bearer ${bobToken}`);
    expect(forbiddenCancel.status).toBe(403);

    // Alice cancels her booking and seats return
    const cancelRes = await request(app)
      .post(`/api/bookings/${bookRes.body.id}/cancel`)
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.status).toBe('cancelled');
    expect(events[0].seatsAvailable).toBe(5);

    // Cannot cancel twice
    const secondCancel = await request(app)
      .post(`/api/bookings/${bookRes.body.id}/cancel`)
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(secondCancel.status).toBe(409);
  });

  it('rejects invalid ticket counts and past events without mutating seats', async () => {
    const { eventRepository, bookingRepository, events } = createInMemoryRepos();
    const app = createApp({ eventRepository, bookingRepository });

    const overRes = await request(app)
      .post('/api/events/1/book')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ tickets: 99 });
    expect(overRes.status).toBe(409);
    expect(events[0].seatsAvailable).toBe(5);

    const pastRes = await request(app)
      .post('/api/events/2/book')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ tickets: 1 });
    expect(pastRes.status).toBe(400);
    expect(events[1].seatsAvailable).toBe(20);
  });
});
