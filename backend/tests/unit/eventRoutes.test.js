const request = require('supertest');
const { createApp } = require('../../src/app');
const { signToken } = require('../../src/utils/jwt');

describe('Events HTTP endpoints', () => {
  const originalSecret = process.env.JWT_SECRET;
  let userToken;
  let adminToken;

  beforeEach(() => {
    process.env.JWT_SECRET = 'event-routes-test-secret';
    userToken = signToken({ userId: 2, email: 'user@example.com', role: 'user' });
    adminToken = signToken({ userId: 1, email: 'admin@example.com', role: 'admin' });
  });

  afterAll(() => {
    process.env.JWT_SECRET = originalSecret;
  });

  function createInMemoryEventRepo(initialEvents = []) {
    const events = initialEvents.map((ev) => ({ ...ev }));
    let nextId = events.length + 1;

    return {
      async findByEventCode(eventCode) {
        return events.find((e) => e.eventCode === eventCode) || null;
      },
      async findById(id) {
        return events.find((e) => e.id === Number(id)) || null;
      },
      async createEvent(data) {
        const event = { id: nextId++, ...data };
        events.push(event);
        return event;
      },
      async findUpcomingEvents(now) {
        return events
          .filter((e) => new Date(e.dateTime) > now)
          .sort((a, b) => new Date(a.dateTime) - new Date(b.dateTime));
      },
      async searchEvents(filters) {
        return events.filter((e) => {
          if (filters.name && !e.name.toLowerCase().includes(filters.name.toLowerCase())) {
            return false;
          }
          if (filters.venue && !e.venue.toLowerCase().includes(filters.venue.toLowerCase())) {
            return false;
          }
          if (filters.category && e.category.toLowerCase() !== filters.category.toLowerCase()) {
            return false;
          }
          if (filters.minPrice !== undefined && e.ticketPrice < filters.minPrice) {
            return false;
          }
          if (filters.maxPrice !== undefined && e.ticketPrice > filters.maxPrice) {
            return false;
          }
          return true;
        });
      },
      async updateEvent(id, updates) {
        const index = events.findIndex((e) => e.id === Number(id));
        if (index === -1) return null;
        events[index] = { ...events[index], ...updates };
        return events[index];
      },
      async deleteEvent(id) {
        const index = events.findIndex((e) => e.id === Number(id));
        if (index === -1) return false;
        events.splice(index, 1);
        return true;
      },
      async addSeats(id, seatsToAdd) {
        const event = events.find((e) => e.id === Number(id));
        if (!event) return null;
        event.seatsAvailable += seatsToAdd;
        return event;
      },
    };
  }

  it('rejects unauthenticated access to GET /api/events with 401', async () => {
    const app = createApp({ eventRepository: createInMemoryEventRepo() });
    const res = await request(app).get('/api/events');

    expect(res.status).toBe(401);
  });

  it('forbids non-admin users from creating, updating, deleting, or adding seats', async () => {
    const app = createApp({ eventRepository: createInMemoryEventRepo() });

    const createRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ eventCode: 'X1' });
    expect(createRes.status).toBe(403);

    const updateRes = await request(app)
      .put('/api/events/1')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ name: 'New' });
    expect(updateRes.status).toBe(403);

    const deleteRes = await request(app)
      .delete('/api/events/1')
      .set('Authorization', `Bearer ${userToken}`);
    expect(deleteRes.status).toBe(403);

    const seatsRes = await request(app)
      .post('/api/events/1/add-seats')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ seats: 10 });
    expect(seatsRes.status).toBe(403);
  });

  it('allows admin to create an event and rejects duplicate eventCode with 409', async () => {
    const app = createApp({ eventRepository: createInMemoryEventRepo() });
    const payload = {
      eventCode: 'CON-2027',
      name: 'Indie Night',
      venue: 'City Hall',
      category: 'concert',
      dateTime: '2027-08-10T19:00:00.000Z',
      ticketPrice: 40,
      seatsAvailable: 100,
    };

    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(payload);

    expect(res.status).toBe(201);
    expect(res.body.eventCode).toBe('CON-2027');

    const dupRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(payload);

    expect(dupRes.status).toBe(409);
  });

  it('lists upcoming events and supports search filters', async () => {
    const repo = createInMemoryEventRepo([
      {
        id: 1,
        eventCode: 'PAST-1',
        name: 'Past Show',
        venue: 'Old Theater',
        category: 'theatre',
        dateTime: '2020-01-01T18:00:00.000Z',
        ticketPrice: 25,
        seatsAvailable: 10,
      },
      {
        id: 2,
        eventCode: 'FUT-1',
        name: 'Jazz Festival',
        venue: 'River Park',
        category: 'concert',
        dateTime: '2027-07-01T18:00:00.000Z',
        ticketPrice: 60,
        seatsAvailable: 80,
      },
      {
        id: 3,
        eventCode: 'FUT-2',
        name: 'Dev Conf',
        venue: 'Tech Hub',
        category: 'conference',
        dateTime: '2027-09-01T09:00:00.000Z',
        ticketPrice: 150,
        seatsAvailable: 200,
      },
    ]);
    const app = createApp({ eventRepository: repo });

    const listRes = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${userToken}`);

    expect(listRes.status).toBe(200);
    expect(listRes.body.events).toHaveLength(2);
    expect(listRes.body.events.map((e) => e.eventCode)).toEqual(['FUT-1', 'FUT-2']);

    const searchRes = await request(app)
      .get('/api/events/search?category=concert&maxPrice=80')
      .set('Authorization', `Bearer ${userToken}`);

    expect(searchRes.status).toBe(200);
    expect(searchRes.body.events).toHaveLength(1);
    expect(searchRes.body.events[0].eventCode).toBe('FUT-1');
  });

  it('allows admin to update, add seats, and delete an event', async () => {
    const repo = createInMemoryEventRepo([
      {
        id: 1,
        eventCode: 'EVT-1',
        name: 'Original Show',
        venue: 'Arena',
        category: 'sports',
        dateTime: '2027-10-10T18:00:00.000Z',
        ticketPrice: 50,
        seatsAvailable: 20,
      },
    ]);
    const app = createApp({ eventRepository: repo });

    const updateRes = await request(app)
      .put('/api/events/1')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Championship Final' });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.name).toBe('Championship Final');

    const seatsRes = await request(app)
      .post('/api/events/1/add-seats')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 50 });
    expect(seatsRes.status).toBe(200);
    expect(seatsRes.body.seatsAvailable).toBe(70);

    const deleteRes = await request(app)
      .delete('/api/events/1')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(deleteRes.status).toBe(200);
  });
});
