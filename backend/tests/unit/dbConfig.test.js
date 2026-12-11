const { getDatabaseUrl, runMigrations } = require('../../src/db/migrate');

describe('Database configuration and migrations', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it('prefers TEST_DATABASE_URL when NODE_ENV is test', () => {
    process.env.NODE_ENV = 'test';
    process.env.TEST_DATABASE_URL = 'postgresql://postgres:pass@localhost:5432/test_db';
    process.env.DATABASE_URL = 'postgresql://postgres:pass@localhost:5432/dev_db';

    expect(getDatabaseUrl()).toBe('postgresql://postgres:pass@localhost:5432/test_db');
  });

  it('falls back to DATABASE_URL when TEST_DATABASE_URL is not set', () => {
    process.env.NODE_ENV = 'test';
    delete process.env.TEST_DATABASE_URL;
    process.env.DATABASE_URL = 'postgresql://postgres:pass@localhost:5432/ci_db';

    expect(getDatabaseUrl()).toBe('postgresql://postgres:pass@localhost:5432/ci_db');
  });

  it('throws a clear error when no database connection string is configured', () => {
    delete process.env.TEST_DATABASE_URL;
    delete process.env.DATABASE_URL;

    expect(() => getDatabaseUrl()).toThrow(/DATABASE_URL/i);
  });

  it('executes schema.sql statements when runMigrations is called', async () => {
    const mockPool = {
      query: jest.fn().mockResolvedValue({ rows: [] }),
    };

    await runMigrations(mockPool);

    expect(mockPool.query).toHaveBeenCalledTimes(1);
    const executedSql = mockPool.query.mock.calls[0][0];
    expect(executedSql).toContain('CREATE TABLE IF NOT EXISTS users');
    expect(executedSql).toContain('CREATE TABLE IF NOT EXISTS events');
    expect(executedSql).toContain('CREATE TABLE IF NOT EXISTS bookings');
  });
});
