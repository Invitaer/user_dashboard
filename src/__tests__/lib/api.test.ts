/**
 * T3.5 — 401 interceptor test (TEST FIRST)
 * Scenario: API returns 401 — session cleared and user redirected
 */

// Mock lib/auth before importing api
jest.mock('@/lib/auth', () => ({
  getToken: jest.fn(() => null),
  logout: jest.fn(),
}));

import { eventsApi, guestsApi } from '@/lib/api';
import { logout } from '@/lib/auth';

const mockLogout = logout as jest.MockedFunction<typeof logout>;

describe('api request() — 401 interceptor', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    global.fetch = jest.fn();
  });

  it('calls logout() when the API returns 401', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: false,
      status: 401,
      json: async () => ({ message: 'Unauthorized' }),
    } as Response);

    // Should NOT throw — 401 is intercepted and handled via logout()
    const result = await eventsApi.findAll();

    expect(mockLogout).toHaveBeenCalledTimes(1);
    expect(result).toBeUndefined();
  });

  it('does NOT call logout() for non-401 errors', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: false,
      status: 403,
      json: async () => ({ message: 'Forbidden' }),
    } as Response);

    await expect(eventsApi.findAll()).rejects.toThrow('Forbidden');
    expect(mockLogout).not.toHaveBeenCalled();
  });

  it('does NOT call logout() for 500 errors', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: false,
      status: 500,
      json: async () => ({ message: 'Internal Server Error' }),
    } as Response);

    await expect(eventsApi.findAll()).rejects.toThrow('Internal Server Error');
    expect(mockLogout).not.toHaveBeenCalled();
  });
});

/**
 * T3.4 — guestsApi search/searchIds/notify-with-search (TEST FIRST)
 * Scenarios: search builds query params; searchIds hits the ids endpoint;
 * notifyAll/notifyPending send `{search}` only when provided.
 */
describe('guestsApi — search, searchIds and filter-aware notify', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({}),
    } as Response);
  });

  it('search() calls GET /user/events/:id/guests with search, page and limit as query params', async () => {
    await guestsApi.search('event-1', { search: 'john', page: 2, limit: 25 });

    const [url, options] = (global.fetch as jest.Mock).mock.calls[0];
    expect(url).toBe(
      'http://localhost:3000/user/events/event-1/guests?search=john&page=2&limit=25',
    );
    expect(options?.method ?? 'GET').toBe('GET');
  });

  it('search() omits the search param entirely when not provided', async () => {
    await guestsApi.search('event-1', { page: 1, limit: 10 });

    const [url] = (global.fetch as jest.Mock).mock.calls[0];
    expect(url).toBe('http://localhost:3000/user/events/event-1/guests?page=1&limit=10');
  });

  it('search() uses default page=1 and limit=10 when not provided', async () => {
    await guestsApi.search('event-1', {});

    const [url] = (global.fetch as jest.Mock).mock.calls[0];
    expect(url).toBe('http://localhost:3000/user/events/event-1/guests?page=1&limit=10');
  });

  it('searchIds() calls GET /user/events/:id/guests/ids with search as a query param', async () => {
    await guestsApi.searchIds('event-1', 'john');

    const [url] = (global.fetch as jest.Mock).mock.calls[0];
    expect(url).toBe('http://localhost:3000/user/events/event-1/guests/ids?search=john');
  });

  it('searchIds() omits the search param when not provided', async () => {
    await guestsApi.searchIds('event-1');

    const [url] = (global.fetch as jest.Mock).mock.calls[0];
    expect(url).toBe('http://localhost:3000/user/events/event-1/guests/ids');
  });

  it('notifyAll() sends an empty body when no search is provided', async () => {
    await guestsApi.notifyAll('event-1');

    const [url, options] = (global.fetch as jest.Mock).mock.calls[0];
    expect(url).toBe('http://localhost:3000/user/events/event-1/guests/notify-all');
    expect(options.method).toBe('POST');
    expect(JSON.parse(options.body)).toEqual({});
  });

  it('notifyAll() sends {search} in the body when provided', async () => {
    await guestsApi.notifyAll('event-1', 'john');

    const [, options] = (global.fetch as jest.Mock).mock.calls[0];
    expect(JSON.parse(options.body)).toEqual({ search: 'john' });
  });

  it('notifyPending() sends an empty body when no search is provided', async () => {
    await guestsApi.notifyPending('event-1');

    const [url, options] = (global.fetch as jest.Mock).mock.calls[0];
    expect(url).toBe('http://localhost:3000/user/events/event-1/guests/notify-pending');
    expect(JSON.parse(options.body)).toEqual({});
  });

  it('notifyPending() sends {search} in the body when provided', async () => {
    await guestsApi.notifyPending('event-1', 'john');

    const [, options] = (global.fetch as jest.Mock).mock.calls[0];
    expect(JSON.parse(options.body)).toEqual({ search: 'john' });
  });
});
