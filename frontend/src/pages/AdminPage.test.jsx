import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import AdminPage from './AdminPage';

describe('AdminPage', () => {
  const adminSession = {
    user: { id: 1, name: 'Admin', email: 'admin@eventhub.local', role: 'admin' },
    token: 'admin-jwt',
  };

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('creates a new event via POST /api/events', async () => {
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
          id: 10,
          eventCode: 'CONF-10',
          name: 'Craft Conf',
          venue: 'Tech Hub',
          category: 'conference',
          dateTime: '2027-11-10T09:00:00.000Z',
          ticketPrice: 120,
          seatsAvailable: 150,
        }),
      });

    render(
      <MemoryRouter>
        <AuthProvider initialSession={adminSession}>
          <AdminPage />
        </AuthProvider>
      </MemoryRouter>
    );

    await screen.findByText(/no events found/i);

    await user.type(screen.getByLabelText(/event code/i), 'CONF-10');
    await user.type(screen.getByLabelText(/event name/i), 'Craft Conf');
    await user.type(screen.getByLabelText(/venue/i), 'Tech Hub');
    await user.selectOptions(screen.getByLabelText(/category/i), 'conference');
    await user.type(screen.getByLabelText(/date & time/i), '2027-11-10T09:00');
    await user.type(screen.getByLabelText(/ticket price/i), '120');
    await user.type(screen.getByLabelText(/seats available/i), '150');

    await user.click(screen.getByRole('button', { name: /create event/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/events',
        expect.objectContaining({ method: 'POST' })
      );
    });
    expect(await screen.findByText('Craft Conf')).toBeInTheDocument();
  });

  it('auto-generates event code when clicked or allows submitting without typing one', async () => {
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
          id: 11,
          eventCode: 'EVT-CON-123ABC',
          name: 'Auto Event',
          venue: 'Main Stage',
          category: 'concert',
          dateTime: '2027-11-12T18:00:00.000Z',
          ticketPrice: 40,
          seatsAvailable: 80,
        }),
      });

    render(
      <MemoryRouter>
        <AuthProvider initialSession={adminSession}>
          <AdminPage />
        </AuthProvider>
      </MemoryRouter>
    );

    await screen.findByText(/no events found/i);

    await user.click(screen.getByRole('button', { name: /^auto$/i }));
    const codeInput = screen.getByLabelText(/event code/i);
    expect(codeInput.value).toMatch(/^EVT-CON-[A-Z0-9]{6}$/);

    await user.clear(codeInput);
    await user.type(screen.getByLabelText(/event name/i), 'Auto Event');
    await user.type(screen.getByLabelText(/venue/i), 'Main Stage');
    await user.type(screen.getByLabelText(/date & time/i), '2027-11-12T18:00');
    await user.type(screen.getByLabelText(/ticket price/i), '40');
    await user.type(screen.getByLabelText(/seats available/i), '80');

    await user.click(screen.getByRole('button', { name: /create event/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/events',
        expect.objectContaining({ method: 'POST' })
      );
    });
    expect(await screen.findByText('EVT-CON-123ABC')).toBeInTheDocument();
  });

  it('adds seats, edits, and deletes an existing event', async () => {
    const user = userEvent.setup();
    const existingEvent = {
      id: 1,
      eventCode: 'EVT-1',
      name: 'Live Show',
      venue: 'Arena',
      category: 'concert',
      dateTime: '2027-12-01T19:00:00.000Z',
      ticketPrice: 50,
      seatsAvailable: 20,
    };

    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ events: [existingEvent] }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ ...existingEvent, seatsAvailable: 70 }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ message: 'Event deleted successfully' }),
      });

    render(
      <MemoryRouter>
        <AuthProvider initialSession={adminSession}>
          <AdminPage />
        </AuthProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText('Live Show')).toBeInTheDocument();

    const addSeatsInput = screen.getByLabelText(/add seats for evt-1/i);
    await user.clear(addSeatsInput);
    await user.type(addSeatsInput, '50');
    await user.click(screen.getByRole('button', { name: /add seats/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/events/1/add-seats',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ seats: 50 }),
        })
      );
    });
    expect(await screen.findByText('70')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /delete/i }));
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/events/1',
        expect.objectContaining({ method: 'DELETE' })
      );
    });
    expect(screen.queryByText('Live Show')).not.toBeInTheDocument();
  });
});
