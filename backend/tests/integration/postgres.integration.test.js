require('dotenv').config();
const request = require('supertest');
const { createApp } = require('../../src/app');
const { getPool, closePool } = require('../../src/db/pool');
const { runMigrations } = require('../../src/db/migrate');
const { seedAdmin } = require('../../src/db/seed');

const hasDatabaseConfig = Boolean(
  process.env.TEST_DATABASE_URL || process.env.DATABASE_URL
);

const describeIfDb = hasDatabaseConfig || process.env.CI === 'true' ? describe : describe.skip;

describeIfDb('PostgreSQL Integration & Concurrency Tests', () => {
  let app;
  let pool;

  beforeAll(async () => {
    process.env.JWT_SECRET = process.env.JWT_SECRET || 'integration-test-jwt-secret';
    pool = getPool();
    await runMigrations(pool);
    app = createApp();
  });

  beforeEach(async () => {
    await pool.query('TRUNCATE TABLE bookings, events, users RESTART IDENTITY CASCADE');
  });

  afterAll(async () => {
    await closePool();
  });

  async function setupAdminAndUser() {
    await seedAdmin({
      name: 'Admin User',
      email: 'admin@eventhub.local',
      password: 'AdminPassword123',
    });

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'admin@eventhub.local',
      password: 'AdminPassword123',
    });

    const userRegister = await request(app).post('/api/auth/register').send({
      name: 'Alice Customer',
      email: 'alice@example.com',
      password: 'UserPassword123',
    });

    return {
      adminToken: adminLogin.body.token,
      userToken: userRegister.body.token,
    };
  }

  it('prevents overselling when concurrent booking requests hit the same event simultaneously', async () => {
    const { adminToken, userToken } = await setupAdminAndUser();

    const eventRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'RACE-2027',
        name: 'Limited VIP Show',
        venue: 'Main Arena',
        category: 'concert',
        dateTime: '2027-11-20T19:00:00.000Z',
        ticketPrice: 100,
        seatsAvailable: 3,
      });

    expect(eventRes.status).toBe(201);
    const eventId = eventRes.body.id;

    // Fire two concurrent booking requests for 2 tickets each when only 3 seats exist
    const [resA, resB] = await Promise.all([
      request(app)
        .post(`/api/events/${eventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 }),
      request(app)
        .post(`/api/events/${eventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 }),
    ]);

    const statuses = [resA.status, resB.status].sort();
    expect(statuses).toEqual([201, 409]);

    const eventsAfter = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${userToken}`);

    expect(eventsAfter.body.events[0].seatsAvailable).toBe(1);
  });

  it('prevents double-cancellation and restores seats exactly once under concurrent cancel requests', async () => {
    const { adminToken, userToken } = await setupAdminAndUser();

    const eventRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'CANCEL-2027',
        name: 'Tech Conference',
        venue: 'Hall A',
        category: 'conference',
        dateTime: '2027-12-01T09:00:00.000Z',
        ticketPrice: 120,
        seatsAvailable: 10,
      });

    const eventId = eventRes.body.id;

    const bookRes = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 4 });

    expect(bookRes.status).toBe(201);
    const bookingId = bookRes.body.id;

    // Fire two concurrent cancel requests for the same booking
    const [cancelA, cancelB] = await Promise.all([
      request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`),
      request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`),
    ]);

    const statuses = [cancelA.status, cancelB.status].sort();
    expect(statuses).toEqual([200, 409]);

    const eventsAfter = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${userToken}`);

    expect(eventsAfter.body.events[0].seatsAvailable).toBe(10);
  });

  it('supports search filters, unique eventCode conflict, and my-bookings history end-to-end', async () => {
    const { adminToken, userToken } = await setupAdminAndUser();

    const createRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'JAZZ-2027',
        name: 'Midnight Jazz',
        venue: 'Blue Note',
        category: 'concert',
        dateTime: '2027-07-15T20:00:00.000Z',
        ticketPrice: 45.5,
        seatsAvailable: 25,
      });

    expect(createRes.status).toBe(201);

    const dupRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'JAZZ-2027',
        name: 'Duplicate Code Event',
        venue: 'Other Venue',
        category: 'concert',
        dateTime: '2027-07-16T20:00:00.000Z',
        ticketPrice: 50,
        seatsAvailable: 10,
      });

    expect(dupRes.status).toBe(409);

    const searchRes = await request(app)
      .get('/api/events/search?name=midnight&minPrice=40&maxPrice=50')
      .set('Authorization', `Bearer ${userToken}`);

    expect(searchRes.status).toBe(200);
    expect(searchRes.body.events).toHaveLength(1);
    expect(searchRes.body.events[0].eventCode).toBe('JAZZ-2027');

    await request(app)
      .post(`/api/events/${createRes.body.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 2 });

    const myBookingsRes = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${userToken}`);

    expect(myBookingsRes.status).toBe(200);
    expect(myBookingsRes.body.bookings).toHaveLength(1);
    expect(myBookingsRes.body.bookings[0]).toMatchObject({
      tickets: 2,
      totalPrice: 91,
      status: 'confirmed',
      eventCode: 'JAZZ-2027',
      eventName: 'Midnight Jazz',
    });
  });
});
