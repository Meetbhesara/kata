import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

const EMPTY_FORM = {
  eventCode: '',
  name: '',
  venue: '',
  category: 'concert',
  dateTime: '',
  ticketPrice: '',
  seatsAvailable: '',
};

function toDateTimeLocalValue(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  const offsetMs = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

function generateEventCodePreview(category = 'concert') {
  const prefix =
    String(category || 'EVT')
      .replace(/[^a-zA-Z0-9]/g, '')
      .slice(0, 3)
      .toUpperCase() || 'EVT';
  const bytes = new Uint8Array(3);
  globalThis.crypto.getRandomValues(bytes);
  const suffix = Array.from(bytes, (b) => b.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
  return `EVT-${prefix}-${suffix}`;
}

export default function AdminPage() {
  const { token } = useAuth();
  const [events, setEvents] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [seatAdditions, setSeatAdditions] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest('/events/search', { token });
      setEvents(data.events || []);
    } catch (err) {
      setError(err.message || 'Failed to load events');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function startEdit(event) {
    setEditingId(event.id);
    setNotice('');
    setError('');
    setForm({
      eventCode: event.eventCode,
      name: event.name,
      venue: event.venue,
      category: event.category,
      dateTime: toDateTimeLocalValue(event.dateTime),
      ticketPrice: String(event.ticketPrice),
      seatsAvailable: String(event.seatsAvailable),
    });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(EMPTY_FORM);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setNotice('');

    const trimmedCode = form.eventCode.trim();
    const payload = {
      ...(trimmedCode ? { eventCode: trimmedCode } : {}),
      name: form.name,
      venue: form.venue,
      category: form.category,
      dateTime: new Date(form.dateTime).toISOString(),
      ticketPrice: Number(form.ticketPrice),
      seatsAvailable: Number(form.seatsAvailable),
    };

    try {
      if (editingId) {
        const updated = await apiRequest(`/events/${editingId}`, {
          method: 'PUT',
          token,
          body: payload,
        });
        setEvents((prev) => prev.map((ev) => (ev.id === editingId ? updated : ev)));
        setNotice(`Updated event ${updated.eventCode}.`);
        cancelEdit();
      } else {
        const created = await apiRequest('/events', {
          method: 'POST',
          token,
          body: payload,
        });
        setEvents((prev) => [...prev, created]);
        setNotice(`Created event ${created.eventCode}.`);
        setForm(EMPTY_FORM);
      }
    } catch (err) {
      setError(err.message || 'Unable to save event');
    }
  }

  async function handleAddSeats(eventId) {
    const rawSeats = seatAdditions[eventId];
    const seats = Number(rawSeats);
    if (!Number.isInteger(seats) || seats < 1) {
      setError('Enter a whole number of seats >= 1');
      return;
    }

    setError('');
    setNotice('');
    try {
      const updated = await apiRequest(`/events/${eventId}/add-seats`, {
        method: 'POST',
        token,
        body: { seats },
      });
      setEvents((prev) => prev.map((ev) => (ev.id === eventId ? updated : ev)));
      setSeatAdditions((prev) => ({ ...prev, [eventId]: '' }));
      setNotice(`Added ${seats} seats to ${updated.eventCode}.`);
    } catch (err) {
      setError(err.message || 'Unable to add seats');
    }
  }

  async function handleDelete(eventId) {
    setError('');
    setNotice('');
    try {
      await apiRequest(`/events/${eventId}`, {
        method: 'DELETE',
        token,
      });
      setEvents((prev) => prev.filter((ev) => ev.id !== eventId));
      if (editingId === eventId) {
        cancelEdit();
      }
      setNotice('Event deleted.');
    } catch (err) {
      setError(err.message || 'Unable to delete event');
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-slate-900">Admin Event Management</h2>
        <p className="text-sm text-slate-500">
          Create new events, update existing details, replenish seats, or remove events.
        </p>
      </div>

      {notice && (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
          {notice}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-md border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm space-y-4"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="text-base font-semibold text-slate-900">
            {editingId ? 'Update Event' : 'Add New Event'}
          </h3>
          {editingId && (
            <button
              type="button"
              onClick={cancelEdit}
              className="text-sm text-slate-500 hover:text-slate-800"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="admin-code" className="block text-xs font-medium text-slate-600 mb-1">
              Event Code
            </label>
            <div className="flex gap-1.5">
              <input
                id="admin-code"
                type="text"
                value={form.eventCode}
                onChange={(e) => updateField('eventCode', e.target.value)}
                placeholder="Auto-generated if blank"
                className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-slate-900 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => updateField('eventCode', generateEventCodePreview(form.category))}
                className="shrink-0 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Auto
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="admin-name" className="block text-xs font-medium text-slate-600 mb-1">
              Event Name
            </label>
            <input
              id="admin-name"
              type="text"
              required
              value={form.name}
              onChange={(e) => updateField('name', e.target.value)}
              placeholder="Annual Tech Conf"
              className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="admin-venue" className="block text-xs font-medium text-slate-600 mb-1">
              Venue
            </label>
            <input
              id="admin-venue"
              type="text"
              required
              value={form.venue}
              onChange={(e) => updateField('venue', e.target.value)}
              placeholder="Convention Center"
              className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="admin-category"
              className="block text-xs font-medium text-slate-600 mb-1"
            >
              Category
            </label>
            <select
              id="admin-category"
              value={form.category}
              onChange={(e) => updateField('category', e.target.value)}
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm focus:border-slate-900 focus:outline-none"
            >
              <option value="concert">Concert</option>
              <option value="conference">Conference</option>
              <option value="sports">Sports</option>
              <option value="theatre">Theatre</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="admin-datetime"
              className="block text-xs font-medium text-slate-600 mb-1"
            >
              Date &amp; Time
            </label>
            <input
              id="admin-datetime"
              type="datetime-local"
              required
              value={form.dateTime}
              onChange={(e) => updateField('dateTime', e.target.value)}
              className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="admin-price" className="block text-xs font-medium text-slate-600 mb-1">
              Ticket Price ($)
            </label>
            <input
              id="admin-price"
              type="number"
              min="0"
              step="0.01"
              required
              value={form.ticketPrice}
              onChange={(e) => updateField('ticketPrice', e.target.value)}
              placeholder="49.99"
              className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="admin-seats" className="block text-xs font-medium text-slate-600 mb-1">
              Seats Available
            </label>
            <input
              id="admin-seats"
              type="number"
              min="0"
              step="1"
              required
              value={form.seatsAvailable}
              onChange={(e) => updateField('seatsAvailable', e.target.value)}
              placeholder="100"
              className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              className="w-full rounded-md bg-slate-900 px-4 py-1.5 text-sm font-medium text-white hover:bg-slate-800"
            >
              {editingId ? 'Update Event' : 'Create Event'}
            </button>
          </div>
        </div>
      </form>

      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading events...</div>
        ) : events.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">No events found.</div>
        ) : (
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Date &amp; Time</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Seats</th>
                <th className="px-4 py-3">Add Seats</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {events.map((event) => (
                <tr key={event.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-mono text-xs text-slate-600">{event.eventCode}</td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-900">{event.name}</div>
                    <div className="text-xs text-slate-500">
                      {event.venue} · {event.category}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {new Date(event.dateTime).toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-slate-900">
                    ${Number(event.ticketPrice).toFixed(2)}
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-900">
                    {event.seatsAvailable}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <input
                        aria-label={`Add seats for ${event.eventCode}`}
                        type="number"
                        min="1"
                        step="1"
                        placeholder="50"
                        value={seatAdditions[event.id] || ''}
                        onChange={(e) =>
                          setSeatAdditions((prev) => ({
                            ...prev,
                            [event.id]: e.target.value,
                          }))
                        }
                        className="w-20 rounded-md border border-slate-300 px-2 py-1 text-xs focus:border-slate-900 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => handleAddSeats(event.id)}
                        className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Add Seats
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex gap-2">
                      <button
                        type="button"
                        onClick={() => startEdit(event)}
                        className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(event.id)}
                        className="rounded-md border border-rose-200 bg-white px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
