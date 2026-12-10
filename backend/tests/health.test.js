const request = require('supertest');
const { createApp } = require('../src/app');

describe('GET /api/health', () => {
  it('returns 200 and service status ok', async () => {
    const app = createApp();
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      status: 'ok',
      service: 'event-ticket-booking-api',
    });
  });
});
