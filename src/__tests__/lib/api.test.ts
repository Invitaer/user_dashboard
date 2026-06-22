/**
 * T3.5 — 401 interceptor test (TEST FIRST)
 * Scenario: API returns 401 — session cleared and user redirected
 */

// Mock lib/auth before importing api
jest.mock('@/lib/auth', () => ({
  getToken: jest.fn(() => null),
  logout: jest.fn(),
}));

import { eventsApi } from '@/lib/api';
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
