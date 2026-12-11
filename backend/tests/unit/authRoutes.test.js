const request = require('supertest');
const { createApp } = require('../../src/app');
const { hashPassword } = require('../../src/utils/password');

describe('Auth HTTP endpoints', () => {
  const originalSecret = process.env.JWT_SECRET;

  beforeEach(() => {
    process.env.JWT_SECRET = 'auth-routes-test-secret';
  });

  afterAll(() => {
    process.env.JWT_SECRET = originalSecret;
  });

  function createInMemoryUserRepo() {
    const users = [];
    let nextId = 1;

    return {
      async findByEmail(email) {
        return users.find((u) => u.email === email) || null;
      },
      async createUser({ name, email, passwordHash, role }) {
        const user = {
          id: nextId++,
          name,
          email,
          password_hash: passwordHash,
          role: role || 'user',
          created_at: new Date(),
        };
        users.push(user);
        return user;
      },
      async seedUser(user) {
        users.push({ id: nextId++, ...user });
      },
    };
  }

  describe('POST /api/auth/register', () => {
    it('registers a new user and returns 201 with user and token', async () => {
      const app = createApp({ userRepository: createInMemoryUserRepo() });

      const res = await request(app).post('/api/auth/register').send({
        name: 'Meet Patel',
        email: 'meet@example.com',
        password: 'Password123',
      });

      expect(res.status).toBe(201);
      expect(res.body.user).toEqual({
        id: 1,
        name: 'Meet Patel',
        email: 'meet@example.com',
        role: 'user',
      });
      expect(typeof res.body.token).toBe('string');
    });

    it('returns 409 when registering with an existing email', async () => {
      const userRepository = createInMemoryUserRepo();
      const app = createApp({ userRepository });

      await request(app).post('/api/auth/register').send({
        name: 'Meet Patel',
        email: 'meet@example.com',
        password: 'Password123',
      });

      const duplicateRes = await request(app).post('/api/auth/register').send({
        name: 'Meet Two',
        email: 'meet@example.com',
        password: 'Password123',
      });

      expect(duplicateRes.status).toBe(409);
      expect(duplicateRes.body).toEqual({ error: 'Email is already registered' });
    });

    it('returns 400 when payload is invalid', async () => {
      const app = createApp({ userRepository: createInMemoryUserRepo() });

      const res = await request(app).post('/api/auth/register').send({
        name: '',
        email: 'bad-email',
        password: '12',
      });

      expect(res.status).toBe(400);
      expect(res.body.error).toBeDefined();
    });
  });

  describe('POST /api/auth/login', () => {
    it('logs in an existing user and returns 200 with user and token', async () => {
      const userRepository = createInMemoryUserRepo();
      await userRepository.seedUser({
        name: 'Admin User',
        email: 'admin@example.com',
        password_hash: await hashPassword('Admin@123'),
        role: 'admin',
      });
      const app = createApp({ userRepository });

      const res = await request(app).post('/api/auth/login').send({
        email: 'admin@example.com',
        password: 'Admin@123',
      });

      expect(res.status).toBe(200);
      expect(res.body.user).toEqual({
        id: 1,
        name: 'Admin User',
        email: 'admin@example.com',
        role: 'admin',
      });
      expect(typeof res.body.token).toBe('string');
    });

    it('returns 401 for wrong password', async () => {
      const userRepository = createInMemoryUserRepo();
      await userRepository.seedUser({
        name: 'Admin User',
        email: 'admin@example.com',
        password_hash: await hashPassword('Admin@123'),
        role: 'admin',
      });
      const app = createApp({ userRepository });

      const res = await request(app).post('/api/auth/login').send({
        email: 'admin@example.com',
        password: 'WrongPassword',
      });

      expect(res.status).toBe(401);
      expect(res.body).toEqual({ error: 'Invalid email or password' });
    });
  });
});
