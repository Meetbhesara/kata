/**
 * Thin Express controller for authentication endpoints.
 * Delegates all business rules to authService and forwards errors to errorHandler.
 */
function createAuthController(authService) {
  async function register(req, res, next) {
    try {
      const result = await authService.register(req.body || {});
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  }

  async function login(req, res, next) {
    try {
      const result = await authService.login(req.body || {});
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  }

  return {
    register,
    login,
  };
}

module.exports = { createAuthController };
