const { Pool } = require('pg');

let sharedPool = null;

/**
 * Resolves the PostgreSQL connection string from environment variables.
 * Uses TEST_DATABASE_URL automatically when NODE_ENV === 'test' if provided.
 */
function getDatabaseUrl() {
  const isTest = process.env.NODE_ENV === 'test';
  const url = isTest
    ? process.env.TEST_DATABASE_URL || process.env.DATABASE_URL
    : process.env.DATABASE_URL;

  if (!url) {
    throw new Error(
      'Database connection string missing. Please set DATABASE_URL (or TEST_DATABASE_URL in test mode).'
    );
  }

  return url;
}

/**
 * Returns a shared pg Pool instance (lazy-initialized so unit tests
 * that do not touch PostgreSQL can load modules without needing env vars).
 */
function getPool() {
  if (!sharedPool) {
    sharedPool = new Pool({
      connectionString: getDatabaseUrl(),
    });
  }
  return sharedPool;
}

/**
 * Gracefully closes the shared pool (used on server shutdown and test teardown).
 */
async function closePool() {
  if (sharedPool) {
    await sharedPool.end();
    sharedPool = null;
  }
}

module.exports = {
  getDatabaseUrl,
  getPool,
  closePool,
};
