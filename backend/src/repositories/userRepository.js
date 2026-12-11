const { getPool } = require('../db/pool');

/**
 * PostgreSQL repository for user persistence.
 * Uses parameterized queries ($1, $2, ...) to prevent SQL injection.
 */
function createUserRepository(customPool) {
  function resolvePool() {
    return customPool || getPool();
  }

  async function findByEmail(email) {
    const result = await resolvePool().query(
      'SELECT id, name, email, password_hash, role, created_at FROM users WHERE email = $1',
      [email]
    );
    return result.rows[0] || null;
  }

  async function findById(id) {
    const result = await resolvePool().query(
      'SELECT id, name, email, role, created_at FROM users WHERE id = $1',
      [id]
    );
    return result.rows[0] || null;
  }

  async function createUser({ name, email, passwordHash, role = 'user' }) {
    const result = await resolvePool().query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, role, created_at`,
      [name, email, passwordHash, role]
    );
    return result.rows[0];
  }

  return {
    findByEmail,
    findById,
    createUser,
  };
}

module.exports = { createUserRepository };
