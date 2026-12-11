/**
 * Custom operational error class with an HTTP status code.
 * Services and validators throw AppError for expected domain failures
 * (e.g. 400 validation, 401 unauthorized, 403 forbidden, 404 not found, 409 conflict).
 */
class AppError extends Error {
  constructor(message, statusCode = 500) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = { AppError };
