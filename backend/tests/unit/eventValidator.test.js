const {
  validateCreateEventInput,
  validateUpdateEventInput,
  validateAddSeatsInput,
  validateSearchFilters,
} = require('../../src/validators/eventValidator');

describe('eventValidator', () => {
  describe('validateCreateEventInput', () => {
    const validPayload = {
      eventCode: ' EVT-101 ',
      name: ' Rock Concert ',
      venue: ' National Arena ',
      category: 'concert',
      dateTime: '2027-05-20T18:30:00.000Z',
      ticketPrice: 49.5,
      seatsAvailable: 120,
    };

    it('normalizes and returns valid event payload', () => {
      const result = validateCreateEventInput(validPayload);

      expect(result).toEqual({
        eventCode: 'EVT-101',
        name: 'Rock Concert',
        venue: 'National Arena',
        category: 'concert',
        dateTime: '2027-05-20T18:30:00.000Z',
        ticketPrice: 49.5,
        seatsAvailable: 120,
      });
    });

    it('returns null eventCode when omitted or blank so service can auto-generate it', () => {
      const omitted = validateCreateEventInput({ ...validPayload, eventCode: undefined });
      const blank = validateCreateEventInput({ ...validPayload, eventCode: '   ' });

      expect(omitted.eventCode).toBeNull();
      expect(blank.eventCode).toBeNull();

      expect(() =>
        validateCreateEventInput({ ...validPayload, name: '' })
      ).toThrow(/name is required/i);
    });

    it('rejects invalid dateTime, negative price, or non-integer seats', () => {
      expect(() =>
        validateCreateEventInput({ ...validPayload, dateTime: 'not-a-date' })
      ).toThrow(/valid date/i);

      expect(() =>
        validateCreateEventInput({ ...validPayload, ticketPrice: -10 })
      ).toThrow(/ticket price/i);

      expect(() =>
        validateCreateEventInput({ ...validPayload, seatsAvailable: 10.5 })
      ).toThrow(/seats available/i);

      expect(() =>
        validateCreateEventInput({ ...validPayload, seatsAvailable: -1 })
      ).toThrow(/seats available/i);
    });
  });

  describe('validateUpdateEventInput', () => {
    it('allows partial valid updates and rejects empty payload', () => {
      expect(validateUpdateEventInput({ name: ' Updated Show ', ticketPrice: 75 })).toEqual({
        name: 'Updated Show',
        ticketPrice: 75,
      });

      expect(() => validateUpdateEventInput({})).toThrow(/at least one field/i);
    });
  });

  describe('validateAddSeatsInput', () => {
    it('accepts whole numbers >= 1 and rejects 0, negative, or decimal values', () => {
      expect(validateAddSeatsInput({ seats: 50 })).toBe(50);

      expect(() => validateAddSeatsInput({ seats: 0 })).toThrow(/whole number/i);
      expect(() => validateAddSeatsInput({ seats: -5 })).toThrow(/whole number/i);
      expect(() => validateAddSeatsInput({ seats: 2.5 })).toThrow(/whole number/i);
    });
  });

  describe('validateSearchFilters', () => {
    it('parses valid filter query parameters and rejects invalid ranges', () => {
      expect(
        validateSearchFilters({
          name: ' jazz ',
          category: 'concert',
          minPrice: '20',
          maxPrice: '100',
          startDate: '2027-01-01',
          endDate: '2027-12-31',
        })
      ).toEqual({
        name: 'jazz',
        category: 'concert',
        minPrice: 20,
        maxPrice: 100,
        startDate: '2027-01-01T00:00:00.000Z',
        endDate: '2027-12-31T00:00:00.000Z',
      });

      expect(() =>
        validateSearchFilters({ minPrice: '200', maxPrice: '50' })
      ).toThrow(/minPrice cannot exceed maxPrice/i);

      expect(() =>
        validateSearchFilters({ startDate: 'invalid-date' })
      ).toThrow(/valid startDate/i);
    });
  });
});
