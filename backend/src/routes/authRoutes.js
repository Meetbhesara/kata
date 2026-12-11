const express = require('express');

/**
 * Creates the Express router for /api/auth endpoints.
 */
function createAuthRouter(authController) {
  const router = express.Router();

  router.post('/register', authController.register);
  router.post('/login', authController.login);

  return router;
}

module.exports = { createAuthRouter };
