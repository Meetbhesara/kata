const { createAuthService } = require('../../src/services/authService');
const { hashPassword } = require('../../src/utils/password');

describe('authService', () => {
  const originalSecret = process.env.JWT_SECRET;

  beforeEach(() => {
    process.env.JWT_SECRET = 'auth-service-test-secret';
  });

  afterAll(() => {
    process.env.JWT_SECRET = originalSecret;
  });

  function createMockRepo(overrides = {}) {
    return {
      findByEmail: jest.fn().mockResolvedValue(null),
      createUser: jest.fn().mockImplementation(async ({ name, email, passwordHash, role }) => ({
        id: 1,
        name,
        email,
        password_hash: passwordHash,
        role: role || 'user',
        created_at: new Date('2026-01-01T00:00:00Z'),
      })),
      ...overrides,
    };
  }

  describe('register', () => {
    it('creates a new user with hashed password and returns user + JWT token', async () => {
      const repo = createMockRepo();
      const authService = createAuthService({ userRepository: repo });

      const result = await authService.register({
        name: '  Ada Lovelace ',
        email: 'Ada@Example.com',
        password: 'Password123',
      });

      expect(repo.findByEmail).toHaveBeenCalledWith('ada@example.com');
      expect(repo.createUser).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Ada Lovelace',
          email: 'ada@example.com',
          role: 'user',
        })
      );
      expect(result.user).toEqual({
        id: 1,
        name: 'Ada Lovelace',
        email: 'ada@example.com',
        role: 'user',
      });
      expect(result.user.password_hash).toBeUndefined();
      expect(typeof result.token).toBe('string');
    });

    it('rejects duplicate email with 409 conflict', async () => {
      const repo = createMockRepo({
        findByEmail: jest.fn().mockResolvedValue({ id: 9, email: 'ada@example.com' }),
      });
      const authService = createAuthService({ userRepository: repo });

      await expect(
        authService.register({
          name: 'Ada',
          email: 'ada@example.com',
          password: 'Password123',
        })
      ).rejects.toMatchObject({
        statusCode: 409,
        message: 'Email is already registered',
      });
    });

    it('rejects invalid input (blank name, invalid email, short password) with 400', async () => {
      const repo = createMockRepo();
      const authService = createAuthService({ userRepository: repo });

      await expect(
        authService.register({ name: '', email: 'ada@example.com', password: 'Password123' })
      ).rejects.toMatchObject({ statusCode: 400 });

      await expect(
        authService.register({ name: 'Ada', email: 'not-an-email', password: 'Password123' })
      ).rejects.toMatchObject({ statusCode: 400 });

      await expect(
        authService.register({ name: 'Ada', email: 'ada@example.com', password: '123' })
      ).rejects.toMatchObject({ statusCode: 400 });
    });
  });

  describe('login', () => {
    it('authenticates valid credentials and returns sanitized user + JWT token', async () => {
      const passwordHash = await hashPassword('Password123');
      const repo = createMockRepo({
        findByEmail: jest.fn().mockResolvedValue({
          id: 5,
          name: 'Ada Lovelace',
          email: 'ada@example.com',
          password_hash: passwordHash,
          role: 'admin',
        }),
      });
      const authService = createAuthService({ userRepository: repo });

      const result = await authService.login({
        email: 'ADA@example.com',
        password: 'Password123',
      });

      expect(repo.findByEmail).toHaveBeenCalledWith('ada@example.com');
      expect(result.user).toEqual({
        id: 5,
        name: 'Ada Lovelace',
        email: 'ada@example.com',
        role: 'admin',
      });
      expect(typeof result.token).toBe('string');
    });

    it('rejects unknown email or wrong password with 401', async () => {
      const passwordHash = await hashPassword('Password123');
      const repo = createMockRepo({
        findByEmail: jest.fn().mockResolvedValue({
          id: 5,
          name: 'Ada',
          email: 'ada@example.com',
          password_hash: passwordHash,
          role: 'user',
        }),
      });
      const authService = createAuthService({ userRepository: repo });

      await expect(
        authService.login({ email: 'ada@example.com', password: 'WrongPassword' })
      ).rejects.toMatchObject({
        statusCode: 401,
        message: 'Invalid email or password',
      });
    });

    it('rejects missing login fields with 400', async () => {
      const repo = createMockRepo();
      const authService = createAuthService({ userRepository: repo });

      await expect(
        authService.login({ email: '', password: '' })
      ).rejects.toMatchObject({ statusCode: 400 });
    });
  });
});
