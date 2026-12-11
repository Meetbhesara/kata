import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import EventsPage from './EventsPage';

describe('EventsPage', () => {
  const session = {
    user: { id: 2, name: 'Alice', email: 'alice@example.com', role: 'user' },
    token: 'user-jwt',
  };

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('loads upcoming events and disables Book button for sold-out or started events', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        events: [
          {
            id: 1,
            eventCode: 'FUT-1',
            name: 'Indie Rock Night',
            venue: 'Main Hall',
            category: 'concert',
            dateTime: '2027-08-20T19:00:00.000Z',
            ticketPrice: 40,
            seatsAvailable: 12,
          },
          {
            id: 2,
            eventCode: 'SOLD-1',
            name: 'Sold Out Gala',
            venue: 'Grand Arena',
            category: 'theatre',
            dateTime: '2027-09-10T19:00:00.000Z',
            ticketPrice: 80,
            seatsAvailable: 0,
          },
          {
            id: 3,
            eventCode: 'PAST-1',
            name: 'Already Started Event',
            venue: 'Old Stage',
            category: 'sports',
            dateTime: '2020-01-01T10:00:00.000Z',
            ticketPrice: 25,
            seatsAvailable: 5,
          },
        ],
      }),
    });

    render(
      <MemoryRouter>
        <AuthProvider initialSession={session}>
          <EventsPage />
        </AuthProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText('Indie Rock Night')).toBeInTheDocument();
    expect(screen.getByText('Sold Out Gala')).toBeInTheDocument();
    expect(screen.getByText('Already Started Event')).toBeInTheDocument();

    const bookButtons = screen.getAllByRole('button', { name: /^book$/i });
    expect(bookButtons[0]).toBeEnabled();
    expect(bookButtons[1]).toBeDisabled();
    expect(bookButtons[2]).toBeDisabled();
  });

  it('searches events via /api/events/search when filters are submitted', async () => {
    const user = userEvent.setup();
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ events: [] }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          events: [
            {
              id: 5,
              eventCode: 'JAZZ-5',
              name: 'Jazz Evening',
              venue: 'Blue Room',
              category: 'concert',
              dateTime: '2027-10-01T20:00:00.000Z',
              ticketPrice: 55,
              seatsAvailable: 30,
            },
          ],
        }),
      });

    render(
      <MemoryRouter>
        <AuthProvider initialSession={session}>
          <EventsPage />
        </AuthProvider>
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText(/search name/i), 'Jazz');
    await user.selectOptions(screen.getByLabelText(/category/i), 'concert');
    await user.click(screen.getByRole('button', { name: /search/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenLastCalledWith(
        '/api/events/search?name=Jazz&category=concert',
        expect.any(Object)
      );
    });
    expect(await screen.findByText('Jazz Evening')).toBeInTheDocument();
  });

  it('opens booking modal, submits ticket count, and updates available seats', async () => {
    const user = userEvent.setup();
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          events: [
            {
              id: 1,
              eventCode: 'FUT-1',
              name: 'Indie Rock Night',
              venue: 'Main Hall',
              category: 'concert',
              dateTime: '2027-08-20T19:00:00.000Z',
              ticketPrice: 40,
              seatsAvailable: 12,
            },
          ],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 99,
          eventId: 1,
          tickets: 3,
          totalPrice: 120,
          status: 'confirmed',
        }),
      });

    render(
      <MemoryRouter>
        <AuthProvider initialSession={session}>
          <EventsPage />
        </AuthProvider>
      </MemoryRouter>
    );

    const bookBtn = await screen.findByRole('button', { name: /^book$/i });
    await user.click(bookBtn);

    const ticketInput = screen.getByLabelText(/number of tickets/i);
    await user.clear(ticketInput);
    await user.type(ticketInput, '3');

    expect(screen.getByText(/\$120\.00/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/events/1/book',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ tickets: 3 }),
        })
      );
    });

    expect(await screen.findByText(/9 left/i)).toBeInTheDocument();
  });
});
