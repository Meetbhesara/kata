import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import MyBookingsPage from './MyBookingsPage';

describe('MyBookingsPage', () => {
  const session = {
    user: { id: 2, name: 'Alice', email: 'alice@example.com', role: 'user' },
    token: 'user-jwt',
  };

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('lists user bookings and shows Cancel button only for cancellable bookings', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        bookings: [
          {
            id: 11,
            eventId: 1,
            eventCode: 'FUT-1',
            eventName: 'Future Concert',
            venue: 'Main Arena',
            eventDateTime: '2027-09-01T19:00:00.000Z',
            tickets: 2,
            totalPrice: 100,
            bookedAt: '2026-12-10T10:00:00.000Z',
            status: 'confirmed',
          },
          {
            id: 12,
            eventId: 2,
            eventCode: 'CAN-1',
            eventName: 'Already Cancelled Show',
            venue: 'Small Hall',
            eventDateTime: '2027-10-01T19:00:00.000Z',
            tickets: 1,
            totalPrice: 50,
            bookedAt: '2026-12-09T10:00:00.000Z',
            status: 'cancelled',
          },
          {
            id: 13,
            eventId: 3,
            eventCode: 'PAST-1',
            eventName: 'Past Event Booking',
            venue: 'Old Stage',
            eventDateTime: '2020-01-01T10:00:00.000Z',
            tickets: 1,
            totalPrice: 30,
            bookedAt: '2019-12-01T10:00:00.000Z',
            status: 'confirmed',
          },
        ],
      }),
    });

    render(
      <MemoryRouter>
        <AuthProvider initialSession={session}>
          <MyBookingsPage />
        </AuthProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText('Future Concert')).toBeInTheDocument();
    expect(screen.getByText('Already Cancelled Show')).toBeInTheDocument();
    expect(screen.getByText('Past Event Booking')).toBeInTheDocument();

    const cancelButtons = screen.getAllByRole('button', { name: /^cancel$/i });
    expect(cancelButtons).toHaveLength(1);
  });

  it('cancels a booking when Cancel is clicked and updates status', async () => {
    const user = userEvent.setup();
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          bookings: [
            {
              id: 11,
              eventId: 1,
              eventCode: 'FUT-1',
              eventName: 'Future Concert',
              venue: 'Main Arena',
              eventDateTime: '2027-09-01T19:00:00.000Z',
              tickets: 2,
              totalPrice: 100,
              bookedAt: '2026-12-10T10:00:00.000Z',
              status: 'confirmed',
            },
          ],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 11,
          status: 'cancelled',
        }),
      });

    render(
      <MemoryRouter>
        <AuthProvider initialSession={session}>
          <MyBookingsPage />
        </AuthProvider>
      </MemoryRouter>
    );

    const cancelBtn = await screen.findByRole('button', { name: /^cancel$/i });
    await user.click(cancelBtn);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/bookings/11/cancel',
        expect.objectContaining({ method: 'POST' })
      );
    });

    expect(await screen.findByText(/^cancelled$/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^cancel$/i })).not.toBeInTheDocument();
  });
});
