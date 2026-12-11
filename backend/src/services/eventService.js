const { AppError } = require('../utils/AppError');
const {
  validateCreateEventInput,
  validateUpdateEventInput,
  validateAddSeatsInput,
  validateSearchFilters,
} = require('../validators/eventValidator');

/**
 * Domain service encapsulating event business rules.
 */
function createEventService({ eventRepository }) {
  async function ensureUniqueEventCode(eventCode, ignoreEventId = null) {
    const existing = await eventRepository.findByEventCode(eventCode);
    if (existing && existing.id !== ignoreEventId) {
      throw new AppError('Event code already exists', 409);
    }
  }

  async function createEvent(payload) {
    const data = validateCreateEventInput(payload);
    await ensureUniqueEventCode(data.eventCode);
    return eventRepository.createEvent(data);
  }

  async function listUpcomingEvents() {
    return eventRepository.findUpcomingEvents(new Date());
  }

  async function searchEvents(query) {
    const filters = validateSearchFilters(query);
    return eventRepository.searchEvents(filters);
  }

  async function updateEvent(id, payload) {
    const existing = await eventRepository.findById(id);
    if (!existing) {
      throw new AppError('Event not found', 404);
    }

    const updates = validateUpdateEventInput(payload);
    if (updates.eventCode) {
      await ensureUniqueEventCode(updates.eventCode, existing.id);
    }

    return eventRepository.updateEvent(id, updates);
  }

  async function deleteEvent(id) {
    const deleted = await eventRepository.deleteEvent(id);
    if (!deleted) {
      throw new AppError('Event not found', 404);
    }
    return { message: 'Event deleted successfully' };
  }

  async function addSeats(id, payload) {
    const seatsToAdd = validateAddSeatsInput(payload);
    const updated = await eventRepository.addSeats(id, seatsToAdd);
    if (!updated) {
      throw new AppError('Event not found', 404);
    }
    return updated;
  }

  return {
    createEvent,
    listUpcomingEvents,
    searchEvents,
    updateEvent,
    deleteEvent,
    addSeats,
  };
}

module.exports = { createEventService };
