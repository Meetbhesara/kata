const { signToken } = require('../../src/utils/jwt');
const { authenticate, authorizeAdmin } = require('../../src/middleware/authMiddleware');

describe('Auth middleware', () => {
  const originalSecret = process.env.JWT_SECRET;

  beforeEach(() => {
    process.env.JWT_SECRET = 'middleware-test-secret';
  });

  afterAll(() => {
    process.env.JWT_SECRET = originalSecret;
  });

  function createMockRes() {
    return {};
  }

  describe('authenticate', () => {
    it('passes 401 AppError to next when Authorization header is missing', () => {
      const req = { headers: {} };
      const next = jest.fn();

      authenticate(req, createMockRes(), next);

      expect(next).toHaveBeenCalledTimes(1);
      const err = next.mock.calls[0][0];
      expect(err.statusCode).toBe(401);
      expect(err.message).toMatch(/authentication required/i);
    });

    it('passes 401 AppError to next when Authorization scheme is not Bearer', () => {
      const req = { headers: { authorization: 'Basic abc123' } };
      const next = jest.fn();

      authenticate(req, createMockRes(), next);

      const err = next.mock.calls[0][0];
      expect(err.statusCode).toBe(401);
    });

    it('attaches decoded user to req.user and calls next() for valid token', () => {
      const token = signToken({ userId: 42, email: 'user@example.com', role: 'user' });
      const req = { headers: { authorization: `Bearer ${token}` } };
      const next = jest.fn();

      authenticate(req, createMockRes(), next);

      expect(next).toHaveBeenCalledWith();
      expect(req.user).toMatchObject({
        userId: 42,
        email: 'user@example.com',
        role: 'user',
      });
    });
  });

  describe('authorizeAdmin', () => {
    it('allows admin users through', () => {
      const req = { user: { userId: 1, role: 'admin' } };
      const next = jest.fn();

      authorizeAdmin(req, createMockRes(), next);

      expect(next).toHaveBeenCalledWith();
    });

    it('rejects non-admin users with 403 AppError', () => {
      const req = { user: { userId: 2, role: 'user' } };
      const next = jest.fn();

      authorizeAdmin(req, createMockRes(), next);

      const err = next.mock.calls[0][0];
      expect(err.statusCode).toBe(403);
      expect(err.message).toMatch(/admin access required/i);
    });
  });
});
