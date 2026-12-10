const express = require('express');
const cors = require('cors');

/**
 * Creates and configures the Express application instance.
 * Kept separate from server startup so tests can import the app directly
 * without binding to a network port.
 */
function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get('/api/health', (req, res) => {
    res.status(200).json({
      status: 'ok',
      service: 'event-ticket-booking-api',
    });
  });

  return app;
}

module.exports = { createApp };
