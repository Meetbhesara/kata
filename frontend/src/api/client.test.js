import { apiRequest, buildQueryString } from './client';

describe('API client', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('builds query strings omitting empty values', () => {
    const qs = buildQueryString({
      name: 'Jazz',
      venue: '',
      category: 'concert',
      minPrice: undefined,
      maxPrice: 100,
    });

    expect(qs).toBe('?name=Jazz&category=concert&maxPrice=100');
  });

  it('sends Authorization header when token is provided and returns JSON', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ events: [] }),
    });

    const data = await apiRequest('/events', { token: 'jwt-123' });

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/events',
      expect.objectContaining({
        method: 'GET',
        headers: expect.objectContaining({
          Authorization: 'Bearer jwt-123',
        }),
      })
    );
    expect(data).toEqual({ events: [] });
  });

  it('throws error message from backend JSON when response is not ok', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: false,
      status: 409,
      json: async () => ({ error: 'Event code already exists' }),
    });

    await expect(
      apiRequest('/events', { method: 'POST', body: {} })
    ).rejects.toThrow('Event code already exists');
  });
});
