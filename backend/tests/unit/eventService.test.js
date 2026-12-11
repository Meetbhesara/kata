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
});
