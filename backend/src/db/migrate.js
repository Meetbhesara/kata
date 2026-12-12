const fs = require('fs');
const path = require('path');
require('dotenv').config();
const { getDatabaseUrl, getPool, closePool } = require('./pool');

/**
 * Reads schema.sql and applies all table/index definitions idempotently.
 * Accepts an optional pool argument so tests can pass a mock or dedicated test pool.
 */
async function runMigrations(pool = getPool()) {
  const schemaPath = path.join(__dirname, 'schema.sql');
  const sql = fs.readFileSync(schemaPath, 'utf8');
  await pool.query(sql);
}

if (require.main === module) {
  runMigrations()
    .then(async () => {
      console.log('Database migrations applied successfully.');
      await closePool();
    })
    .catch(async (err) => {
      console.error('Migration failed:', err.message || err.code || err);
      if (Array.isArray(err.errors)) {
        err.errors.forEach((inner) => console.error(' - Detail:', inner.message || inner.code || inner));
      }
      await closePool();
      process.exit(1);
    });
}

module.exports = {
  getDatabaseUrl,
  runMigrations,
};
