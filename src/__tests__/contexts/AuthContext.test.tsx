/**
 * AuthProvider — session bootstrap.
 *
 * The provider mounts on EVERY route, including /login, where there is no
 * session by definition. These tests pin that an unauthenticated probe stays
 * quiet: no redirect, no reload loop, and a bounded number of renders.
 */

import { render, screen, waitFor } from '@testing-library/react';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';

jest.mock('@/lib/api', () => ({
  authApi: { me: jest.fn(), login: jest.fn() },
}));

jest.mock('@/lib/auth', () => ({
  getUser: jest.fn(() => null),
  setUser: jest.fn(),
  clearUser: jest.fn(),
  logout: jest.fn(),
}));

import { authApi } from '@/lib/api';
import { clearUser, getUser, logout } from '@/lib/auth';

const mockMe = authApi.me as jest.MockedFunction<typeof authApi.me>;
const mockGetUser = getUser as jest.MockedFunction<typeof getUser>;
const mockClearUser = clearUser as jest.MockedFunction<typeof clearUser>;
const mockLogout = logout as jest.MockedFunction<typeof logout>;

const USER = { id: 'u1', email: 'a@test.com', name: 'Ana' };

/** Counts how often a consumer re-renders, which is the reported symptom. */
let renderCount = 0;

function Consumer() {
  const { user, isLoading } = useAuth();
  renderCount += 1;
  return (
    <div>
      <span data-testid="user">{user?.name ?? 'anonymous'}</span>
      <span data-testid="loading">{String(isLoading)}</span>
    </div>
  );
}

function renderProvider() {
  renderCount = 0;
  return render(
    <AuthProvider>
      <Consumer />
    </AuthProvider>,
  );
}

describe('AuthProvider on an unauthenticated route (/login)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetUser.mockReturnValue(null);
  });

  it('never triggers a logout when the probe finds no session', async () => {
    // `authApi.me()` resolves undefined on 401 — see api.ts. If this turned
    // into a logout, the redirect would remount the provider and loop forever.
    mockMe.mockResolvedValue(undefined as never);

    renderProvider();

    await waitFor(() => {
      expect(screen.getByTestId('loading')).toHaveTextContent('false');
    });
    expect(mockLogout).not.toHaveBeenCalled();
    expect(screen.getByTestId('user')).toHaveTextContent('anonymous');
  });

  it('settles in a bounded number of renders', async () => {
    mockMe.mockResolvedValue(undefined as never);

    renderProvider();

    await waitFor(() => {
      expect(screen.getByTestId('loading')).toHaveTextContent('false');
    });

    // Mount + the single settle when the probe resolves. Anything beyond that
    // is the provider churning on an unstable context value.
    expect(renderCount).toBeLessThanOrEqual(2);
  });

  it('keeps the context value identity stable across a parent re-render', async () => {
    mockMe.mockResolvedValue(undefined as never);

    // Identity, not render count: a parent re-render always re-renders children
    // passed as elements, so counting renders here would measure React's normal
    // behaviour rather than the memo. What the memo owes us is that consumers
    // deeper in the tree are not invalidated by a NEW context object.
    const seen: { isLoading: boolean }[] = [];
    function IdentityProbe() {
      seen.push(useAuth());
      return null;
    }

    const { rerender } = render(
      <AuthProvider>
        <IdentityProbe />
      </AuthProvider>,
    );
    // Wait for the probe to SETTLE — `seen.length > 0` is already true on the
    // first render, which would capture the pre-settle value and compare
    // across a legitimate state change.
    await waitFor(() => {
      expect(seen[seen.length - 1]?.isLoading).toBe(false);
    });

    const beforeRerender = seen[seen.length - 1];
    rerender(
      <AuthProvider>
        <IdentityProbe />
      </AuthProvider>,
    );

    expect(seen[seen.length - 1]).toBe(beforeRerender);
  });

  it('drops a stale cached user when the probe comes back empty', async () => {
    mockGetUser.mockReturnValue(USER);
    mockMe.mockResolvedValue(undefined as never);

    renderProvider();

    await waitFor(() => {
      expect(screen.getByTestId('user')).toHaveTextContent('anonymous');
    });
    expect(mockClearUser).toHaveBeenCalled();
  });
});

describe('AuthProvider with a live session', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetUser.mockReturnValue(null);
  });

  it('adopts the identity the API reports', async () => {
    mockMe.mockResolvedValue(USER);

    renderProvider();

    await waitFor(() => {
      expect(screen.getByTestId('user')).toHaveTextContent('Ana');
    });
    expect(mockLogout).not.toHaveBeenCalled();
  });

  it('paints the cached user immediately, before the probe answers', async () => {
    mockGetUser.mockReturnValue(USER);
    let resolveProbe: (u: typeof USER) => void = () => {};
    mockMe.mockReturnValue(new Promise((resolve) => { resolveProbe = resolve; }));

    renderProvider();

    // Cached value is on screen while the request is still in flight.
    expect(screen.getByTestId('user')).toHaveTextContent('Ana');

    resolveProbe(USER);
    await waitFor(() => {
      expect(screen.getByTestId('loading')).toHaveTextContent('false');
    });
  });
});
