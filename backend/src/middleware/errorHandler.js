const { AppError } = require('../utils/AppError');

/**
 * Handles requests that do not match any registered Express route.
 */
function notFoundHandler(req, res, next) {
  next(new AppError('Route not found', 404));
}

/**
 * Centralized Express error middleware (must take 4 parameters: err, req, res, next).
 * Operational errors return their exact message and status code;
 * unexpected errors return a safe 500 response without leaking internals.
 */
function errorHandler(err, req, res, _next) {
  if (err instanceof AppError || err.isOperational) {
    return res.status(err.statusCode || 500).json({
      error: err.message,
    });
  }

  if (process.env.NODE_ENV !== 'test') {
    console.error('[Unhandled Error]', err);
  }

  return res.status(500).json({
    error: 'Internal server error',
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
