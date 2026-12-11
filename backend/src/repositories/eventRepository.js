const { getPool } = require('../db/pool');
const { AppError } = require('../utils/AppError');

const EVENT_COLUMNS = `
  id,
  event_code,
  name,
  venue,
  category,
  date_time,
  ticket_price,
  seats_available,
  created_at,
  updated_at
`;

function mapEventRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    eventCode: row.event_code,
    name: row.name,
    venue: row.venue,
    category: row.category,
    dateTime: row.date_time instanceof Date ? row.date_time.toISOString() : row.date_time,
    ticketPrice: Number(row.ticket_price),
    seatsAvailable: row.seats_available,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * PostgreSQL repository for event CRUD, search, and seat management.
 */
function createEventRepository(customPool) {
  function resolvePool() {
    return customPool || getPool();
  }

  async function findByEventCode(eventCode) {
    const result = await resolvePool().query(
      `SELECT ${EVENT_COLUMNS} FROM events WHERE event_code = $1`,
      [eventCode]
    );
    return mapEventRow(result.rows[0]);
  }

  async function findById(id) {
    const result = await resolvePool().query(
      `SELECT ${EVENT_COLUMNS} FROM events WHERE id = $1`,
      [id]
    );
    return mapEventRow(result.rows[0]);
  }

  async function createEvent(data) {
    try {
      const result = await resolvePool().query(
        `INSERT INTO events (event_code, name, venue, category, date_time, ticket_price, seats_available)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING ${EVENT_COLUMNS}`,
        [
          data.eventCode,
          data.name,
          data.venue,
          data.category,
          data.dateTime,
          data.ticketPrice,
          data.seatsAvailable,
        ]
      );
      return mapEventRow(result.rows[0]);
    } catch (err) {
      if (err.code === '23505') {
        throw new AppError('Event code already exists', 409);
      }
      throw err;
    }
  }

  async function findUpcomingEvents(now = new Date()) {
    const result = await resolvePool().query(
      `SELECT ${EVENT_COLUMNS}
       FROM events
       WHERE date_time > $1
       ORDER BY date_time ASC`,
      [now.toISOString()]
    );
    return result.rows.map(mapEventRow);
  }

  async function searchEvents(filters = {}) {
    const conditions = [];
    const values = [];

    const addCondition = (sqlTemplate, value) => {
      values.push(value);
      conditions.push(sqlTemplate.replace('$?', `$${values.length}`));
    };

    if (filters.name) {
      addCondition('name ILIKE $?', `%${filters.name}%`);
    }
    if (filters.venue) {
      addCondition('venue ILIKE $?', `%${filters.venue}%`);
    }
    if (filters.category) {
      addCondition('LOWER(category) = LOWER($?)', filters.category);
    }
    if (filters.startDate) {
      addCondition('date_time >= $?', filters.startDate);
    }
    if (filters.endDate) {
      addCondition('date_time <= $?', filters.endDate);
    }
    if (filters.minPrice !== undefined) {
      addCondition('ticket_price >= $?', filters.minPrice);
    }
    if (filters.maxPrice !== undefined) {
      addCondition('ticket_price <= $?', filters.maxPrice);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const result = await resolvePool().query(
      `SELECT ${EVENT_COLUMNS}
       FROM events
       ${whereClause}
       ORDER BY date_time ASC`,
      values
    );
    return result.rows.map(mapEventRow);
  }

  async function updateEvent(id, updates) {
    const columnMap = {
      eventCode: 'event_code',
      name: 'name',
      venue: 'venue',
      category: 'category',
      dateTime: 'date_time',
      ticketPrice: 'ticket_price',
      seatsAvailable: 'seats_available',
    };

    const assignments = [];
    const values = [];

    for (const [key, column] of Object.entries(columnMap)) {
      if (updates[key] !== undefined) {
        values.push(updates[key]);
        assignments.push(`${column} = $${values.length}`);
      }
    }

    assignments.push('updated_at = NOW()');
    values.push(id);

    try {
      const result = await resolvePool().query(
        `UPDATE events
         SET ${assignments.join(', ')}
         WHERE id = $${values.length}
         RETURNING ${EVENT_COLUMNS}`,
        values
      );
      return mapEventRow(result.rows[0]);
    } catch (err) {
      if (err.code === '23505') {
        throw new AppError('Event code already exists', 409);
      }
      throw err;
    }
  }

  async function deleteEvent(id) {
    const result = await resolvePool().query(
      'DELETE FROM events WHERE id = $1 RETURNING id',
      [id]
    );
    return result.rowCount > 0;
  }

  async function addSeats(id, seatsToAdd) {
    const result = await resolvePool().query(
      `UPDATE events
       SET seats_available = seats_available + $1,
           updated_at = NOW()
       WHERE id = $2
       RETURNING ${EVENT_COLUMNS}`,
      [seatsToAdd, id]
    );
    return mapEventRow(result.rows[0]);
  }

  return {
    findByEventCode,
    findById,
    createEvent,
    findUpcomingEvents,
    searchEvents,
    updateEvent,
    deleteEvent,
    addSeats,
  };
}

module.exports = {
  createEventRepository,
  mapEventRow,
};
