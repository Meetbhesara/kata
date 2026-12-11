const request = require('supertest');
const express = require('express');
const { AppError } = require('../../src/utils/AppError');
const { notFoundHandler, errorHandler } = require('../../src/middleware/errorHandler');

describe('Error handling middleware', () => {
  it('returns 404 JSON for unknown routes', async () => {
    const app = express();
    app.use(notFoundHandler);
    app.use(errorHandler);

    const res = await request(app).get('/api/does-not-exist');

    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      error: 'Route not found',
    });
  });

  it('returns custom statusCode and message for operational AppError', async () => {
    const app = express();
    app.get('/fail', (req, res, next) => {
      next(new AppError('Duplicate event code', 409));
    });
    app.use(errorHandler);

    const res = await request(app).get('/fail');

    expect(res.status).toBe(409);
    expect(res.body).toEqual({
      error: 'Duplicate event code',
    });
  });

  it('returns 500 Internal server error for unexpected errors', async () => {
    const app = express();
    app.get('/crash', (req, res, next) => {
      next(new Error('Database exploded'));
    });
    app.use(errorHandler);

    const res = await request(app).get('/crash');

    expect(res.status).toBe(500);
    expect(res.body).toEqual({
      error: 'Internal server error',
    });
  });
});
