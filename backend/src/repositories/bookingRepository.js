const { getPool } = require('../db/pool');
const { mapEventRow } = require('./eventRepository');

function mapBookingRow(row) {
  if (!row) return null;
  const booking = {
    id: row.id,
    userId: row.user_id,
    eventId: row.event_id,
    tickets: row.tickets,
    totalPrice: Number(row.total_price),
    bookedAt: row.booked_at instanceof Date ? row.booked_at.toISOString() : row.booked_at,
    status: row.status,
  };

  if (row.event_code !== undefined) {
    booking.eventCode = row.event_code;
  }
  if (row.event_name !== undefined) {
    booking.eventName = row.event_name;
  }
  if (row.venue !== undefined) {
    booking.venue = row.venue;
  }
  if (row.category !== undefined) {
    booking.category = row.category;
  }
  if (row.event_date_time !== undefined) {
    booking.eventDateTime =
      row.event_date_time instanceof Date
        ? row.event_date_time.toISOString()
        : row.event_date_time;
  }

  return booking;
}

function createTxContext(client) {
  return {
    async findEventByIdForUpdate(eventId) {
      const result = await client.query(
        `SELECT id, event_code, name, venue, category, date_time, ticket_price, seats_available, created_at, updated_at
         FROM events
         WHERE id = $1
         FOR UPDATE`,
        [eventId]
      );
      return mapEventRow(result.rows[0]);
    },

    async decrementEventSeats(eventId, tickets) {
      const result = await client.query(
        `UPDATE events
         SET seats_available = seats_available - $1,
             updated_at = NOW()
         WHERE id = $2
         RETURNING id, event_code, name, venue, category, date_time, ticket_price, seats_available, created_at, updated_at`,
        [tickets, eventId]
      );
      return mapEventRow(result.rows[0]);
    },

    async incrementEventSeats(eventId, tickets) {
      const result = await client.query(
        `UPDATE events
         SET seats_available = seats_available + $1,
             updated_at = NOW()
         WHERE id = $2
         RETURNING id, event_code, name, venue, category, date_time, ticket_price, seats_available, created_at, updated_at`,
        [tickets, eventId]
      );
      return mapEventRow(result.rows[0]);
    },

    async createBooking({ userId, eventId, tickets, totalPrice, status }) {
      const result = await client.query(
        `INSERT INTO bookings (user_id, event_id, tickets, total_price, status)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, user_id, event_id, tickets, total_price, booked_at, status`,
        [userId, eventId, tickets, totalPrice, status]
      );
      return mapBookingRow(result.rows[0]);
    },

    async findBookingByIdForUpdate(bookingId) {
      const result = await client.query(
        `SELECT b.id, b.user_id, b.event_id, b.tickets, b.total_price, b.booked_at, b.status,
                e.date_time AS event_date_time
         FROM bookings b
         INNER JOIN events e ON e.id = b.event_id
         WHERE b.id = $1
         FOR UPDATE OF b, e`,
        [bookingId]
      );
      return mapBookingRow(result.rows[0]);
    },

    async markBookingCancelled(bookingId) {
      const result = await client.query(
        `UPDATE bookings
         SET status = 'cancelled'
         WHERE id = $1
         RETURNING id, user_id, event_id, tickets, total_price, booked_at, status`,
        [bookingId]
      );
      return mapBookingRow(result.rows[0]);
    },
  };
}

/**
 * PostgreSQL repository for bookings using ACID transactions and
 * pessimistic row-level locks (SELECT ... FOR UPDATE).
 */
function createBookingRepository(customPool) {
  function resolvePool() {
    return customPool || getPool();
  }

  async function runInTransaction(work) {
    const client = await resolvePool().connect();
    try {
      await client.query('BEGIN');
      const tx = createTxContext(client);
      const result = await work(tx);
      await client.query('COMMIT');
      return result;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async function findBookingsByUserId(userId) {
    const result = await resolvePool().query(
      `SELECT b.id, b.user_id, b.event_id, b.tickets, b.total_price, b.booked_at, b.status,
              e.event_code, e.name AS event_name, e.venue, e.category, e.date_time AS event_date_time
       FROM bookings b
       INNER JOIN events e ON e.id = b.event_id
       WHERE b.user_id = $1
       ORDER BY b.booked_at DESC, b.id DESC`,
      [userId]
    );
    return result.rows.map(mapBookingRow);
  }

  return {
    runInTransaction,
    findBookingsByUserId,
  };
}

module.exports = {
  createBookingRepository,
  mapBookingRow,
};
