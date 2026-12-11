import { useState } from 'react';
import { apiRequest } from '../api/client';

export default function BookingModal({ event, token, onClose, onBooked }) {
  const [tickets, setTickets] = useState(1);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const numericTickets = Number(tickets) || 0;
  const totalPrice = (numericTickets * Number(event.ticketPrice)).toFixed(2);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const booking = await apiRequest(`/events/${event.id}/book`, {
        method: 'POST',
        token,
        body: { tickets: Number(tickets) },
      });
      onBooked(event.id, Number(tickets), booking);
    } catch (err) {
      setError(err.message || 'Booking failed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4"
    >
      <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 shadow-lg">
        <div className="flex items-start justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 id="booking-modal-title" className="text-lg font-semibold text-slate-900">
              Book Tickets
            </h3>
            <p className="text-sm text-slate-500">{event.name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-sm text-slate-400 hover:text-slate-700"
          >
            Close
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="rounded-md bg-slate-50 p-3 text-sm text-slate-700 space-y-1">
            <div className="flex justify-between">
              <span className="text-slate-500">Venue</span>
              <span className="font-medium text-slate-900">{event.venue}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Price per ticket</span>
              <span className="font-medium text-slate-900">
                ${Number(event.ticketPrice).toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Seats available</span>
              <span className="font-medium text-slate-900">{event.seatsAvailable}</span>
            </div>
          </div>

          <div>
            <label
              htmlFor="ticket-count-input"
              className="block text-sm font-medium text-slate-700 mb-1"
            >
              Number of tickets
            </label>
            <input
              id="ticket-count-input"
              type="number"
              min={1}
              max={event.seatsAvailable}
              step={1}
              required
              value={tickets}
              onChange={(e) => setTickets(e.target.value)}
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-sm">
            <span className="text-slate-600">Total price</span>
            <span className="text-base font-semibold text-slate-900">${totalPrice}</span>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {submitting ? 'Booking...' : 'Confirm Booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
