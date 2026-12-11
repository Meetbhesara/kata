const { hashPassword, verifyPassword } = require('../../src/utils/password');
const { signToken, verifyToken } = require('../../src/utils/jwt');

describe('Password and JWT utilities', () => {
  const originalSecret = process.env.JWT_SECRET;

  beforeEach(() => {
    process.env.JWT_SECRET = 'unit-test-secret-key';
  });

  afterAll(() => {
    process.env.JWT_SECRET = originalSecret;
  });

  it('hashes a password and verifies matching password', async () => {
    const hash = await hashPassword('Secret123!');
    expect(hash).not.toBe('Secret123!');

    const isMatch = await verifyPassword('Secret123!', hash);
    const isWrong = await verifyPassword('WrongPass!', hash);

    expect(isMatch).toBe(true);
    expect(isWrong).toBe(false);
  });

  it('signs and verifies a JWT token with user payload', () => {
    const token = signToken({ userId: 7, email: 'ada@example.com', role: 'user' });
    expect(typeof token).toBe('string');

    const payload = verifyToken(token);
    expect(payload.userId).toBe(7);
    expect(payload.email).toBe('ada@example.com');
    expect(payload.role).toBe('user');
  });

  it('throws 401 AppError when verifying an invalid token', () => {
    expect(() => verifyToken('invalid.jwt.token')).toThrow(/invalid or expired token/i);
  });
});
