import { useCallback, useEffect, useState } from 'react';
import { apiRequest, buildQueryString } from '../api/client';
import { useAuth } from '../context/AuthContext';
import BookingModal from '../components/BookingModal';

const INITIAL_FILTERS = {
  name: '',
  venue: '',
  category: '',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: '',
};

export default function EventsPage() {
  const { token } = useAuth();
  const [events, setEvents] = useState([]);
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [selectedEvent, setSelectedEvent] = useState(null);

  const loadUpcomingEvents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest('/events', { token });
      setEvents(data.events || []);
    } catch (err) {
      setError(err.message || 'Failed to load events');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadUpcomingEvents();
  }, [loadUpcomingEvents]);

  async function handleSearch(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    setNotice('');
    try {
      const qs = buildQueryString(filters);
      const path = qs ? `/events/search${qs}` : '/events';
      const data = await apiRequest(path, { token });
      setEvents(data.events || []);
    } catch (err) {
      setError(err.message || 'Search failed');
    } finally {
      setLoading(false);
    }
  }

  function handleReset() {
    setFilters(INITIAL_FILTERS);
    setNotice('');
    loadUpcomingEvents();
  }

  function handleBooked(eventId, ticketCount) {
    setEvents((prev) =>
      prev.map((ev) =>
        ev.id === eventId
          ? { ...ev, seatsAvailable: Math.max(0, ev.seatsAvailable - ticketCount) }
          : ev
      )
    );
    setSelectedEvent(null);
    setNotice(`Booked ${ticketCount} ticket(s) successfully.`);
  }

  function updateFilter(field, value) {
    setFilters((prev) => ({ ...prev, [field]: value }));
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Upcoming Events</h2>
          <p className="text-sm text-slate-500">
            Browse upcoming events, filter by category or price, and reserve seats.
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSearch}
        className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="filter-name" className="block text-xs font-medium text-slate-600 mb-1">
              Search Name
            </label>
            <input
              id="filter-name"
              type="text"
              value={filters.name}
              onChange={(e) => updateFilter('name', e.target.value)}
              placeholder="e.g. Jazz, Tech"
              className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="filter-venue" className="block text-xs font-medium text-slate-600 mb-1">
              Venue
            </label>
            <input
              id="filter-venue"
              type="text"
              value={filters.venue}
              onChange={(e) => updateFilter('venue', e.target.value)}
              placeholder="e.g. City Hall"
              className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="filter-category"
              className="block text-xs font-medium text-slate-600 mb-1"
            >
              Category
            </label>
            <select
              id="filter-category"
              value={filters.category}
              onChange={(e) => updateFilter('category', e.target.value)}
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm focus:border-slate-900 focus:outline-none"
            >
              <option value="">All Categories</option>
              <option value="concert">Concert</option>
              <option value="conference">Conference</option>
              <option value="sports">Sports</option>
              <option value="theatre">Theatre</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label
                htmlFor="filter-min-price"
                className="block text-xs font-medium text-slate-600 mb-1"
              >
                Min Price
              </label>
              <input
                id="filter-min-price"
                type="number"
                min="0"
                step="0.01"
                value={filters.minPrice}
                onChange={(e) => updateFilter('minPrice', e.target.value)}
                placeholder="0"
                className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm focus:border-slate-900 focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="filter-max-price"
                className="block text-xs font-medium text-slate-600 mb-1"
              >
                Max Price
              </label>
              <input
                id="filter-max-price"
                type="number"
                min="0"
                step="0.01"
                value={filters.maxPrice}
                onChange={(e) => updateFilter('maxPrice', e.target.value)}
                placeholder="500"
                className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm focus:border-slate-900 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="filter-start-date"
              className="block text-xs font-medium text-slate-600 mb-1"
            >
              From Date
            </label>
            <input
              id="filter-start-date"
              type="date"
              value={filters.startDate}
              onChange={(e) => updateFilter('startDate', e.target.value)}
              className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="filter-end-date"
              className="block text-xs font-medium text-slate-600 mb-1"
            >
              To Date
            </label>
            <input
              id="filter-end-date"
              type="date"
              value={filters.endDate}
              onChange={(e) => updateFilter('endDate', e.target.value)}
              className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2 flex items-end gap-2">
            <button
              type="submit"
              className="rounded-md bg-slate-900 px-4 py-1.5 text-sm font-medium text-white hover:bg-slate-800"
            >
              Search
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="rounded-md border border-slate-300 bg-white px-4 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Reset
            </button>
          </div>
        </div>
      </form>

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

      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading events...</div>
        ) : events.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No matching events found.
          </div>
        ) : (
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Event</th>
                <th className="px-4 py-3">Venue</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Date &amp; Time</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Availability</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {events.map((event) => {
                const isSoldOut = event.seatsAvailable <= 0;
                const hasStarted = new Date(event.dateTime) <= new Date();
                const isDisabled = isSoldOut || hasStarted;

                return (
                  <tr key={event.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">
                      {event.eventCode}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900">{event.name}</td>
                    <td className="px-4 py-3 text-slate-600">{event.venue}</td>
                    <td className="px-4 py-3 capitalize text-slate-600">{event.category}</td>
                    <td className="px-4 py-3 text-slate-600">
                      {new Date(event.dateTime).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900">
                      ${Number(event.ticketPrice).toFixed(2)}
                    </td>
                    <td className="px-4 py-3">
                      {isSoldOut ? (
                        <span className="inline-block rounded border border-rose-200 bg-rose-50 px-2 py-0.5 text-xs font-medium text-rose-700">
                          Sold Out
                        </span>
                      ) : hasStarted ? (
                        <span className="inline-block rounded border border-slate-200 bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                          Started
                        </span>
                      ) : (
                        <span className="inline-block rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-700">
                          {event.seatsAvailable} left
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        disabled={isDisabled}
                        onClick={() => setSelectedEvent(event)}
                        className="rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
                      >
                        Book
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {selectedEvent && (
        <BookingModal
          event={selectedEvent}
          token={token}
          onClose={() => setSelectedEvent(null)}
          onBooked={handleBooked}
        />
      )}
    </div>
  );
}
