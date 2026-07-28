/**
 * T3.5 — 401 interceptor test (TEST FIRST)
 * Scenario: API returns 401 — session cleared and user redirected
 */

// Mock lib/auth before importing api
jest.mock('@/lib/auth', () => ({
  logout: jest.fn(),
}));

import { authApi, eventsApi, guestsApi } from '@/lib/api';
import { logout } from '@/lib/auth';

const mockLogout = logout as jest.MockedFunction<typeof logout>;

describe('authApi.me() — identity probe, not a guarded call', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    global.fetch = jest.fn();
  });

  it('treats 401 as "nobody is signed in" instead of ending the session', async () => {
    // On /login a 401 here is the EXPECTED answer. Routing it through the
    // session-expiry path redirects to /login, which remounts the provider,
    // which probes again — an infinite reload loop.
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: false,
      status: 401,
      json: async () => ({ message: 'Unauthorized' }),
    } as Response);

    const result = await authApi.me();

    expect(mockLogout).not.toHaveBeenCalled();
    expect(result).toBeUndefined();
  });

  it('does not leak its opt-out flag into the fetch options', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ id: 'u1' }),
    } as Response);

    await authApi.me();

    const [, init] = (global.fetch as jest.Mock).mock.calls[0];
    expect(init).not.toHaveProperty('endSessionOn401');
    expect(init.credentials).toBe('include');
  });

  it('leaves every other endpoint on the session-expiry path', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: false,
      status: 401,
      json: async () => ({ message: 'Unauthorized' }),
    } as Response);

    await eventsApi.findAll();

    expect(mockLogout).toHaveBeenCalledTimes(1);
  });
});

describe('authApi.resendVerification() — unauthenticated by definition', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 202,
      json: async () => ({ message: 'ok' }),
    } as Response);
  });

  it('POSTs the address to /auth/resend-verification', async () => {
    await authApi.resendVerification('ana@example.com');

    const [url, init] = (global.fetch as jest.Mock).mock.calls[0];
    expect(url).toBe('http://localhost:3000/auth/resend-verification');
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body)).toEqual({ email: 'ana@example.com' });
  });

  it('does not end the session on 401 — the caller has none to end', async () => {
    // This runs on /login, where nobody is signed in. Routing it through the
    // expiry path would redirect to /login and remount the caller.
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: false,
      status: 401,
      json: async () => ({ message: 'Unauthorized' }),
    } as Response);

    await authApi.resendVerification('ana@example.com');

    expect(mockLogout).not.toHaveBeenCalled();
  });
});

describe('api request() — cookie session transport', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => [],
    } as Response);
  });

  it('sends credentials so the browser attaches the httpOnly session cookie', async () => {
    await eventsApi.findAll();

    const [, init] = (global.fetch as jest.Mock).mock.calls[0];
    expect(init.credentials).toBe('include');
  });

  it('sends no Authorization header — the JWT is no longer readable by JS', async () => {
    await eventsApi.findAll();

    const [, init] = (global.fetch as jest.Mock).mock.calls[0];
    expect(init.headers).not.toHaveProperty('Authorization');
  });
});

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
