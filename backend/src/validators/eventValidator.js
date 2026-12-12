const { AppError } = require('../utils/AppError');

function requireNonEmptyString(value, fieldLabel) {
  const trimmed = typeof value === 'string' ? value.trim() : '';
  if (!trimmed) {
    throw new AppError(`${fieldLabel} is required`, 400);
  }
  return trimmed;
}

function optionalTrimmedString(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed || null;
}

function requireValidDateIso(value, fieldLabel) {
  if (!value) {
    throw new AppError(`Valid ${fieldLabel} is required`, 400);
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new AppError(`Valid ${fieldLabel} is required`, 400);
  }
  return parsed.toISOString();
}

function requireNonNegativePrice(value, fieldLabel = 'ticket price') {
  if (value === undefined || value === null || value === '' || typeof value === 'boolean') {
    throw new AppError(`Valid ${fieldLabel} (>= 0) is required`, 400);
  }
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) {
    throw new AppError(`Valid ${fieldLabel} (>= 0) is required`, 400);
  }
  return Math.round(num * 100) / 100;
}

function requireWholeNumber(value, fieldLabel, min = 0) {
  if (value === undefined || value === null || value === '' || typeof value === 'boolean') {
    throw new AppError(`${fieldLabel} must be a whole number >= ${min}`, 400);
  }
  const num = Number(value);
  if (!Number.isInteger(num) || num < min) {
    throw new AppError(`${fieldLabel} must be a whole number >= ${min}`, 400);
  }
  return num;
}

/**
 * Validates and normalizes the payload for creating a new event.
 */
function validateCreateEventInput(payload = {}) {
  return {
    eventCode: optionalTrimmedString(payload.eventCode),
    name: requireNonEmptyString(payload.name, 'Event name'),
    venue: requireNonEmptyString(payload.venue, 'Venue'),
    category: requireNonEmptyString(payload.category, 'Category'),
    dateTime: requireValidDateIso(payload.dateTime, 'dateTime'),
    ticketPrice: requireNonNegativePrice(payload.ticketPrice, 'ticket price'),
    seatsAvailable: requireWholeNumber(payload.seatsAvailable, 'Seats available', 0),
  };
}

/**
 * Validates and normalizes partial update fields for PUT /api/events/:id.
 */
function validateUpdateEventInput(payload = {}) {
  const fieldValidators = {
    eventCode: (val) => requireNonEmptyString(val, 'Event code'),
    name: (val) => requireNonEmptyString(val, 'Event name'),
    venue: (val) => requireNonEmptyString(val, 'Venue'),
    category: (val) => requireNonEmptyString(val, 'Category'),
    dateTime: (val) => requireValidDateIso(val, 'dateTime'),
    ticketPrice: (val) => requireNonNegativePrice(val, 'ticket price'),
    seatsAvailable: (val) => requireWholeNumber(val, 'Seats available', 0),
  };

  const updates = {};
  for (const [field, validate] of Object.entries(fieldValidators)) {
    if (payload[field] !== undefined) {
      updates[field] = validate(payload[field]);
    }
  }

  if (Object.keys(updates).length === 0) {
    throw new AppError('At least one field must be provided to update', 400);
  }

  return updates;
}

/**
 * Validates { seats } body for POST /api/events/:id/add-seats.
 */
function validateAddSeatsInput(payload = {}) {
  return requireWholeNumber(payload.seats, 'Seats', 1);
}

/**
 * Validates query string parameters for GET /api/events/search.
 */
function validateSearchFilters(query = {}) {
  const filters = {};

  for (const textField of ['name', 'venue', 'category']) {
    if (typeof query[textField] === 'string' && query[textField].trim()) {
      filters[textField] = query[textField].trim();
    }
  }

  if (query.startDate) {
    filters.startDate = requireValidDateIso(query.startDate, 'startDate');
  }
  if (query.endDate) {
    filters.endDate = requireValidDateIso(query.endDate, 'endDate');
  }
  if (filters.startDate && filters.endDate && filters.startDate > filters.endDate) {
    throw new AppError('startDate cannot be after endDate', 400);
  }

  if (query.minPrice !== undefined && query.minPrice !== '') {
    filters.minPrice = requireNonNegativePrice(query.minPrice, 'minPrice');
  }
  if (query.maxPrice !== undefined && query.maxPrice !== '') {
    filters.maxPrice = requireNonNegativePrice(query.maxPrice, 'maxPrice');
  }
  if (
    filters.minPrice !== undefined &&
    filters.maxPrice !== undefined &&
    filters.minPrice > filters.maxPrice
  ) {
    throw new AppError('minPrice cannot exceed maxPrice', 400);
  }

  return filters;
}

module.exports = {
  requireWholeNumber,
  validateCreateEventInput,
  validateUpdateEventInput,
  validateAddSeatsInput,
  validateSearchFilters,
};
