const { AppError } = require('../utils/AppError');
const { validateCreateEventInput } = require('../validators/eventValidator');

/**
 * Domain service encapsulating event business rules.
 */
function createEventService({ eventRepository }) {
  async function createEvent(payload) {
    const data = validateCreateEventInput(payload);

    const existing = await eventRepository.findByEventCode(data.eventCode);
    if (existing) {
      throw new AppError('Event code already exists', 409);
    }

    return eventRepository.createEvent(data);
  }

  async function listUpcomingEvents() {
    return eventRepository.findUpcomingEvents(new Date());
  }

  return {
    createEvent,
    listUpcomingEvents,
  };
}

module.exports = { createEventService };
