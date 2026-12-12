const { createEventService } = require('../../src/services/eventService');

describe('eventService', () => {
  function createMockEventRepo(overrides = {}) {
    return {
      findByEventCode: jest.fn().mockResolvedValue(null),
      findById: jest.fn().mockResolvedValue(null),
      createEvent: jest.fn().mockImplementation(async (data) => ({ id: 1, ...data })),
      findUpcomingEvents: jest.fn().mockResolvedValue([]),
      searchEvents: jest.fn().mockResolvedValue([]),
      updateEvent: jest.fn(),
      deleteEvent: jest.fn(),
      addSeats: jest.fn(),
      ...overrides,
    };
  }

  describe('createEvent', () => {
    it('creates a new event when eventCode is unique', async () => {
      const repo = createMockEventRepo();
      const service = createEventService({ eventRepository: repo });

      const created = await service.createEvent({
        eventCode: 'CONF-2027',
        name: 'Tech Summit',
        venue: 'Convention Center',
        category: 'conference',
        dateTime: '2027-06-15T10:00:00.000Z',
        ticketPrice: 99,
        seatsAvailable: 200,
      });

      expect(repo.findByEventCode).toHaveBeenCalledWith('CONF-2027');
      expect(repo.createEvent).toHaveBeenCalledTimes(1);
      expect(created.id).toBe(1);
      expect(created.eventCode).toBe('CONF-2027');
    });

    it('auto-generates a unique eventCode when omitted and retries on collision', async () => {
      const repo = createMockEventRepo({
        findByEventCode: jest
          .fn()
          .mockResolvedValueOnce({ id: 99, eventCode: 'COLLISION' })
          .mockResolvedValueOnce(null),
      });
      const service = createEventService({ eventRepository: repo });

      const created = await service.createEvent({
        name: 'Auto Code Concert',
        venue: 'City Hall',
        category: 'concert',
        dateTime: '2027-06-15T10:00:00.000Z',
        ticketPrice: 50,
        seatsAvailable: 100,
      });

      expect(repo.findByEventCode).toHaveBeenCalledTimes(2);
      expect(created.eventCode).toMatch(/^EVT-CON-[A-F0-9]{6}$/);
    });

    it('rejects duplicate eventCode with 409 Conflict', async () => {
      const repo = createMockEventRepo({
        findByEventCode: jest.fn().mockResolvedValue({ id: 5, eventCode: 'CONF-2027' }),
      });
      const service = createEventService({ eventRepository: repo });

      await expect(
        service.createEvent({
          eventCode: 'CONF-2027',
          name: 'Tech Summit',
          venue: 'Convention Center',
          category: 'conference',
          dateTime: '2027-06-15T10:00:00.000Z',
          ticketPrice: 99,
          seatsAvailable: 200,
        })
      ).rejects.toMatchObject({
        statusCode: 409,
        message: 'Event code already exists',
      });
    });
  });

  describe('listUpcomingEvents', () => {
    it('delegates to repository with current timestamp', async () => {
      const sampleEvents = [{ id: 1, name: 'Future Jazz Night' }];
      const repo = createMockEventRepo({
        findUpcomingEvents: jest.fn().mockResolvedValue(sampleEvents),
      });
      const service = createEventService({ eventRepository: repo });

      const events = await service.listUpcomingEvents();

      expect(repo.findUpcomingEvents).toHaveBeenCalledWith(expect.any(Date));
      expect(events).toEqual(sampleEvents);
    });
  });

  describe('searchEvents', () => {
    it('validates filters and delegates to eventRepository.searchEvents', async () => {
      const repo = createMockEventRepo({
        searchEvents: jest.fn().mockResolvedValue([{ id: 3, name: 'Jazz Live' }]),
      });
      const service = createEventService({ eventRepository: repo });

      const results = await service.searchEvents({ name: ' Jazz ', minPrice: '10' });

      expect(repo.searchEvents).toHaveBeenCalledWith({
        name: 'Jazz',
        minPrice: 10,
      });
      expect(results).toEqual([{ id: 3, name: 'Jazz Live' }]);
    });
  });

  describe('updateEvent', () => {
    it('updates an existing event and preserves its own eventCode', async () => {
      const existing = { id: 10, eventCode: 'EVT-10', name: 'Old Name' };
      const repo = createMockEventRepo({
        findById: jest.fn().mockResolvedValue(existing),
        findByEventCode: jest.fn().mockResolvedValue(existing),
        updateEvent: jest.fn().mockResolvedValue({ ...existing, name: 'New Name' }),
      });
      const service = createEventService({ eventRepository: repo });

      const updated = await service.updateEvent(10, {
        eventCode: 'EVT-10',
        name: 'New Name',
      });

      expect(repo.updateEvent).toHaveBeenCalledWith(10, {
        eventCode: 'EVT-10',
        name: 'New Name',
      });
      expect(updated.name).toBe('New Name');
    });

    it('rejects updating eventCode to a code owned by a different event', async () => {
      const repo = createMockEventRepo({
        findById: jest.fn().mockResolvedValue({ id: 10, eventCode: 'EVT-10' }),
        findByEventCode: jest.fn().mockResolvedValue({ id: 99, eventCode: 'EVT-99' }),
      });
      const service = createEventService({ eventRepository: repo });

      await expect(
        service.updateEvent(10, { eventCode: 'EVT-99' })
      ).rejects.toMatchObject({
        statusCode: 409,
        message: 'Event code already exists',
      });
    });

    it('throws 404 when updating a non-existent event', async () => {
      const repo = createMockEventRepo();
      const service = createEventService({ eventRepository: repo });

      await expect(
        service.updateEvent(404, { name: 'Missing' })
      ).rejects.toMatchObject({ statusCode: 404 });
    });
  });

  describe('deleteEvent', () => {
    it('deletes an existing event and throws 404 if missing', async () => {
      const repo = createMockEventRepo({
        deleteEvent: jest.fn()
          .mockResolvedValueOnce(true)
          .mockResolvedValueOnce(false),
      });
      const service = createEventService({ eventRepository: repo });

      await expect(service.deleteEvent(10)).resolves.toEqual({
        message: 'Event deleted successfully',
      });

      await expect(service.deleteEvent(999)).rejects.toMatchObject({
        statusCode: 404,
      });
    });
  });

  describe('addSeats', () => {
    it('adds whole number of seats to an existing event', async () => {
      const repo = createMockEventRepo({
        addSeats: jest.fn().mockResolvedValue({ id: 1, seatsAvailable: 150 }),
      });
      const service = createEventService({ eventRepository: repo });

      const updated = await service.addSeats(1, { seats: 50 });

      expect(repo.addSeats).toHaveBeenCalledWith(1, 50);
      expect(updated.seatsAvailable).toBe(150);
    });

    it('throws 404 if target event does not exist', async () => {
      const repo = createMockEventRepo({
        addSeats: jest.fn().mockResolvedValue(null),
      });
      const service = createEventService({ eventRepository: repo });

      await expect(service.addSeats(999, { seats: 10 })).rejects.toMatchObject({
        statusCode: 404,
      });
    });
  });
});
