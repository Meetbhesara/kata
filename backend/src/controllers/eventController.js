const { parsePositiveId } = require('../utils/parseId');

/**
 * Thin Express controller for /api/events endpoints.
 */
function createEventController(eventService) {
  async function create(req, res, next) {
    try {
      const event = await eventService.createEvent(req.body || {});
      res.status(201).json(event);
    } catch (err) {
      next(err);
    }
  }

  async function listUpcoming(req, res, next) {
    try {
      const events = await eventService.listUpcomingEvents();
      res.status(200).json({ events });
    } catch (err) {
      next(err);
    }
  }

  async function search(req, res, next) {
    try {
      const events = await eventService.searchEvents(req.query || {});
      res.status(200).json({ events });
    } catch (err) {
      next(err);
    }
  }

  async function update(req, res, next) {
    try {
      const eventId = parsePositiveId(req.params.id, 'event ID');
      const updated = await eventService.updateEvent(eventId, req.body || {});
      res.status(200).json(updated);
    } catch (err) {
      next(err);
    }
  }

  async function remove(req, res, next) {
    try {
      const eventId = parsePositiveId(req.params.id, 'event ID');
      const result = await eventService.deleteEvent(eventId);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  }

  async function addSeats(req, res, next) {
    try {
      const eventId = parsePositiveId(req.params.id, 'event ID');
      const updated = await eventService.addSeats(eventId, req.body || {});
      res.status(200).json(updated);
    } catch (err) {
      next(err);
    }
  }

  return {
    create,
    listUpcoming,
    search,
    update,
    remove,
    addSeats,
  };
}

module.exports = { createEventController };
