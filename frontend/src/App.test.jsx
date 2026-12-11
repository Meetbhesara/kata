import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import App, { AppRoutes } from './App';

describe('App shell and navigation', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('renders the application title and sign in link when logged out', () => {
    render(<App />);
    expect(screen.getByRole('heading', { level: 1, name: /^eventhub$/i })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: /sign in to eventhub/i })
    ).toBeInTheDocument();
  });

  it('shows Admin navigation link only for admin users', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ events: [] }),
    });

    const adminSession = {
      user: { id: 1, name: 'System Admin', email: 'admin@eventhub.local', role: 'admin' },
      token: 'admin-jwt',
    };

    render(
      <AuthProvider initialSession={adminSession}>
        <MemoryRouter initialEntries={['/login']}>
          <AppRoutes />
        </MemoryRouter>
      </AuthProvider>
    );

    expect(await screen.findByRole('heading', { name: /upcoming events/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /^events$/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /my bookings/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /^admin$/i })).toBeInTheDocument();
  });
});
