import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function MyBookingsPage() {
  const { token } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [cancellingId, setCancellingId] = useState(null);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest('/bookings/me', { token });
      setBookings(data.bookings || []);
    } catch (err) {
      setError(err.message || 'Failed to load bookings');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  async function handleCancel(bookingId) {
    setError('');
    setNotice('');
    setCancellingId(bookingId);

    try {
      await apiRequest(`/bookings/${bookingId}/cancel`, {
        method: 'POST',
        token,
      });
      setBookings((prev) =>
        prev.map((item) => (item.id === bookingId ? { ...item, status: 'cancelled' } : item))
      );
      setNotice('Booking cancelled and seats restored.');
    } catch (err) {
      setError(err.message || 'Unable to cancel booking');
    } finally {
      setCancellingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-slate-900">My Bookings</h2>
        <p className="text-sm text-slate-500">
          Review your ticket reservations and cancel eligible upcoming bookings.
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

      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading bookings...</div>
        ) : bookings.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            You have no bookings yet.
          </div>
        ) : (
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <th className="px-4 py-3">Event</th>
                <th className="px-4 py-3">Venue</th>
                <th className="px-4 py-3">Event Date</th>
                <th className="px-4 py-3">Tickets</th>
                <th className="px-4 py-3">Total Paid</th>
                <th className="px-4 py-3">Booked At</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bookings.map((booking) => {
                const canCancel =
                  booking.status === 'confirmed' &&
                  new Date(booking.eventDateTime) > new Date();

                return (
                  <tr key={booking.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{booking.eventName}</div>
                      <div className="font-mono text-xs text-slate-500">{booking.eventCode}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{booking.venue}</td>
                    <td className="px-4 py-3 text-slate-600">
                      {new Date(booking.eventDateTime).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-slate-900">{booking.tickets}</td>
                    <td className="px-4 py-3 font-medium text-slate-900">
                      ${Number(booking.totalPrice).toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-slate-500">
                      {new Date(booking.bookedAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3">
                      {booking.status === 'confirmed' ? (
                        <span className="inline-block rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium capitalize text-emerald-700">
                          {booking.status}
                        </span>
                      ) : (
                        <span className="inline-block rounded border border-slate-200 bg-slate-100 px-2 py-0.5 text-xs font-medium capitalize text-slate-600">
                          {booking.status}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {canCancel ? (
                        <button
                          type="button"
                          disabled={cancellingId === booking.id}
                          onClick={() => handleCancel(booking.id)}
                          className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                        >
                          {cancellingId === booking.id ? 'Cancelling...' : 'Cancel'}
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
