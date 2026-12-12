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

function parseHostname(connectionString) {
  try {
    return new URL(connectionString).hostname;
  } catch {
    return '';
  }
}

/**
 * Builds pg Pool configuration.
 * Enables SSL automatically for external production hosts (with a domain dot,
 * e.g. Render External, Neon, Supabase) while keeping localhost and
 * Render internal hostnames (e.g. dpg-xxx-a) non-SSL unless DATABASE_SSL=true.
 */
function getPoolConfig() {
  const connectionString = getDatabaseUrl();
  if (process.env.DATABASE_SSL === 'false') {
    return { connectionString };
  }

  const hostname = parseHostname(connectionString);
  const isLocalhost = hostname === 'localhost' || hostname === '127.0.0.1';
  const isExternalHost = hostname.includes('.') && !isLocalhost;
  const useSsl =
    process.env.DATABASE_SSL === 'true' ||
    (process.env.NODE_ENV === 'production' && isExternalHost);

  return useSsl
    ? { connectionString, ssl: { rejectUnauthorized: false } }
    : { connectionString };
}

/**
 * Returns a shared pg Pool instance (lazy-initialized so unit tests
 * that do not touch PostgreSQL can load modules without needing env vars).
 */
function getPool() {
  if (!sharedPool) {
    sharedPool = new Pool(getPoolConfig());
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
  getPoolConfig,
  getPool,
  closePool,
};
