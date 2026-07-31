/**
 * T3.18 / T4.3 — GuestsPage test (TEST FIRST)
 * Scenarios: loads guests (paginated), opens create modal, opens edit modal,
 * delete confirm, debounced search, page reset on new search, stale response
 * ignored, selection persists across page change, select-all-matching.
 */

import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import GuestsPage from '@/app/dashboard/guests/page';
import { RsvpStatus } from '@/types';
import type { Guest, Event, PaginatedResult } from '@/types';

jest.mock('@/lib/api', () => ({
  eventsApi: {
    findAll: jest.fn(),
  },
  guestsApi: {
    search: jest.fn(),
    searchIds: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
    notifySelected: jest.fn(),
    notifyAll: jest.fn(),
    notifyPending: jest.fn(),
  },
}));

import { eventsApi, guestsApi } from '@/lib/api';

const mockEventsApi = eventsApi as jest.Mocked<typeof eventsApi>;
const mockGuestsApi = guestsApi as jest.Mocked<typeof guestsApi>;

const mockEvent: Event = {
  id: 'event-1',
  name: 'Mi Boda',
  slug: 'mi-boda',
  date: '2026-12-15T00:00:00.000Z',
  eventType: 'wedding',
  location: 'Buenos Aires',
  userId: 'user-1',
  createdAt: '2026-01-01T00:00:00.000Z',
};

const makeGuest = (overrides: Partial<Guest> = {}): Guest => ({
  id: 'guest-1',
  name: 'Ana García',
  phone: '+52 55 1234 5678',
  email: 'ana@test.com',
  rsvpStatus: RsvpStatus.PENDING,
  tableId: null,
  invitationSent: false,
  eventId: 'event-1',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  tickets: 1,
  tableNumber: null,
  additionalPhones: [],
  ...overrides,
});

const mockGuest = makeGuest();

const page1Result = (overrides: Partial<PaginatedResult<Guest>> = {}): PaginatedResult<Guest> => ({
  data: [mockGuest],
  total: 1,
  ...overrides,
});

// The page reads its data through react-query, so every render needs a client.
// A FRESH one per test — a shared client would leak cached pages between tests.
// retry:false keeps failures deterministic; nothing else is overridden, so the
// page's own refetchInterval/placeholderData stay under test.
const renderPage = () =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <GuestsPage />
    </QueryClientProvider>,
  );

describe('GuestsPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders loading state initially', () => {
    mockEventsApi.findAll.mockReturnValue(new Promise(() => {})); // never resolves
    renderPage();

    expect(screen.getByText(/loading guests/i)).toBeInTheDocument();
  });

  it('renders guest list after loading', async () => {
    mockEventsApi.findAll.mockResolvedValueOnce([mockEvent]);
    mockGuestsApi.search.mockResolvedValueOnce(page1Result());

    renderPage();

    await waitFor(() => {
      expect(screen.getByText('Ana García')).toBeInTheDocument();
    });

    expect(mockGuestsApi.search).toHaveBeenCalledWith('event-1', {
      search: undefined,
      page: 1,
      limit: 10,
    });
  });

  it('renders empty state when no guests', async () => {
    mockEventsApi.findAll.mockResolvedValueOnce([mockEvent]);
    mockGuestsApi.search.mockResolvedValueOnce(page1Result({ data: [], total: 0 }));

    renderPage();

    await waitFor(() => {
      expect(screen.getByText(/no guests yet/i)).toBeInTheDocument();
    });
  });

  it('renders error when no event found', async () => {
    mockEventsApi.findAll.mockResolvedValueOnce([]);

    renderPage();

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument();
    });
  });

  it('opens create modal when "Nuevo invitado" button is clicked', async () => {
    const user = userEvent.setup();
    mockEventsApi.findAll.mockResolvedValueOnce([mockEvent]);
    mockGuestsApi.search.mockResolvedValueOnce(page1Result());

    renderPage();

    await waitFor(() => {
      expect(screen.getByText('Ana García')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /nuevo invitado/i }));

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /nuevo invitado/i })).toBeInTheDocument();
  });

  it('opens edit modal when Edit button is clicked', async () => {
    const user = userEvent.setup();
    mockEventsApi.findAll.mockResolvedValueOnce([mockEvent]);
    mockGuestsApi.search.mockResolvedValueOnce(page1Result());

    renderPage();

    await waitFor(() => {
      expect(screen.getByText('Ana García')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /editar/i }));

    expect(screen.getByText('Editar invitado')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Ana García')).toBeInTheDocument();
  });

  it('refetches the current page from the server after a successful create, instead of blindly prepending locally (T-fix-1)', async () => {
    const user = userEvent.setup();
    const newGuest: Guest = makeGuest({ id: 'guest-new', name: 'Carlos Ruiz' });
    mockEventsApi.findAll.mockResolvedValueOnce([mockEvent]);
    mockGuestsApi.search.mockResolvedValueOnce(page1Result());
    mockGuestsApi.create.mockResolvedValueOnce(newGuest);

    renderPage();

    await waitFor(() => {
      expect(screen.getByText('Ana García')).toBeInTheDocument();
    });

    // The refetch (triggered by a successful create) returns the SERVER's
    // page, which is the only source of truth for `data` + `total`.
    mockGuestsApi.search.mockResolvedValueOnce(
      page1Result({ data: [newGuest, mockGuest], total: 2 }),
    );

    await user.click(screen.getByRole('button', { name: /nuevo invitado/i }));

    await user.type(screen.getByLabelText(/nombre/i), 'Carlos Ruiz');
    await user.type(screen.getByLabelText(/teléfono/i), '+52 55 0000 0000');

    await user.click(screen.getByRole('button', { name: /crear invitado/i }));

    await waitFor(() => {
      expect(mockGuestsApi.create).toHaveBeenCalledWith(
        'event-1',
        expect.objectContaining({ name: 'Carlos Ruiz' }),
      );
    });

    // Refetch happened — a SECOND guestsApi.search call, not a local splice.
    await waitFor(() => {
      expect(mockGuestsApi.search).toHaveBeenCalledTimes(2);
    });

    await waitFor(() => {
      expect(screen.getByText('Carlos Ruiz')).toBeInTheDocument();
    });
  });

  it('shows DeleteConfirmDialog when delete is triggered from GuestList', async () => {
    const user = userEvent.setup();
    mockEventsApi.findAll.mockResolvedValueOnce([mockEvent]);
    mockGuestsApi.search.mockResolvedValueOnce(page1Result());

    renderPage();

    await waitFor(() => {
      expect(screen.getByText('Ana García')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /eliminar/i }));

    expect(screen.getByRole('dialog', { name: /delete guest/i })).toBeInTheDocument();
  });

  it('refetches the current page from the server after a successful delete, reflecting server truth for total (T-fix-1)', async () => {
    const user = userEvent.setup();
    mockEventsApi.findAll.mockResolvedValueOnce([mockEvent]);
    mockGuestsApi.search.mockResolvedValueOnce(page1Result({ data: [mockGuest], total: 1 }));
    mockGuestsApi.remove.mockResolvedValueOnce(undefined);

    renderPage();

    await waitFor(() => {
      expect(screen.getByText('Ana García')).toBeInTheDocument();
    });

    // The refetch after delete returns the SERVER's new total (0), not a
    // locally-spliced array.
    mockGuestsApi.search.mockResolvedValueOnce(page1Result({ data: [], total: 0 }));

    await user.click(screen.getByRole('button', { name: /eliminar/i }));
    await user.click(screen.getByRole('button', { name: /^delete$/i }));

    await waitFor(() => {
      expect(mockGuestsApi.remove).toHaveBeenCalledWith('event-1', mockGuest.id);
    });

    // Refetch happened — a SECOND guestsApi.search call, not a local filter.
    await waitFor(() => {
      expect(mockGuestsApi.search).toHaveBeenCalledTimes(2);
    });

    await waitFor(() => {
      expect(screen.getByText(/no guests yet/i)).toBeInTheDocument();
    });
  });
});

describe('GuestsPage — debounced search + pagination (T4.3)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('does NOT fire a search request per keystroke — only one request after the debounce settles', async () => {
    mockEventsApi.findAll.mockResolvedValueOnce([mockEvent]);
    mockGuestsApi.search.mockResolvedValue(page1Result());

    renderPage();

    await act(async () => {
      await Promise.resolve();
    });
    await waitFor(() => {
      expect(screen.getByText('Ana García')).toBeInTheDocument();
    });

    mockGuestsApi.search.mockClear();

    const input = screen.getByPlaceholderText(/buscar/i);
    fireEvent.change(input, { target: { value: 'j' } });
    fireEvent.change(input, { target: { value: 'jo' } });
    fireEvent.change(input, { target: { value: 'joh' } });
    fireEvent.change(input, { target: { value: 'john' } });

    // No request fired yet — debounce window hasn't elapsed.
    expect(mockGuestsApi.search).not.toHaveBeenCalled();

    await act(async () => {
      jest.advanceTimersByTime(300);
      await Promise.resolve();
    });

    expect(mockGuestsApi.search).toHaveBeenCalledTimes(1);
    expect(mockGuestsApi.search).toHaveBeenCalledWith('event-1', {
      search: 'john',
      page: 1,
      limit: 10,
    });
  });

  it('resets to page 1 when a new search term settles', async () => {
    mockEventsApi.findAll.mockResolvedValueOnce([mockEvent]);
    mockGuestsApi.search.mockResolvedValueOnce(
      page1Result({ data: [makeGuest()], total: 37 }),
    );

    renderPage();

    await waitFor(() => {
      expect(screen.getByText('Ana García')).toBeInTheDocument();
    });

    mockGuestsApi.search.mockResolvedValueOnce(
      page1Result({ data: [makeGuest({ id: 'guest-2', name: 'Page 2 Guest' })], total: 37 }),
    );

    // Move to page 2
    await userEvent.setup({ advanceTimers: jest.advanceTimersByTime }).click(
      screen.getByRole('button', { name: /siguiente/i }),
    );

    await waitFor(() => {
      expect(screen.getByText('Page 2 Guest')).toBeInTheDocument();
    });

    expect(mockGuestsApi.search).toHaveBeenLastCalledWith('event-1', {
      search: undefined,
      page: 2,
      limit: 10,
    });

    // Typing resets `page` to 1 SYNCHRONOUSLY (before the debounce settles),
    // which fires one immediate fetch for page 1 under the still-old filter —
    // then, once the debounce settles, a final fetch uses the new term.
    mockGuestsApi.search.mockResolvedValueOnce(
      page1Result({ data: [makeGuest()], total: 37 }),
    );
    mockGuestsApi.search.mockResolvedValueOnce(
      page1Result({ data: [makeGuest({ id: 'guest-3', name: 'John Match' })], total: 1 }),
    );

    const input = screen.getByPlaceholderText(/buscar/i);
    fireEvent.change(input, { target: { value: 'john' } });

    await act(async () => {
      jest.advanceTimersByTime(300);
      await Promise.resolve();
    });

    await waitFor(() => {
      expect(mockGuestsApi.search).toHaveBeenLastCalledWith('event-1', {
        search: 'john',
        page: 1,
        limit: 10,
      });
    });
  });

  it('fires exactly ONE search request at settle time when a new search is typed from page 2 (no stale-page race, T-fix-2)', async () => {
    mockEventsApi.findAll.mockResolvedValueOnce([mockEvent]);
    mockGuestsApi.search.mockResolvedValueOnce(
      page1Result({ data: [makeGuest()], total: 37 }),
    );

    renderPage();

    await waitFor(() => {
      expect(screen.getByText('Ana García')).toBeInTheDocument();
    });

    mockGuestsApi.search.mockResolvedValueOnce(
      page1Result({ data: [makeGuest({ id: 'guest-2', name: 'Page 2 Guest' })], total: 37 }),
    );
    await userEvent.setup({ advanceTimers: jest.advanceTimersByTime }).click(
      screen.getByRole('button', { name: /siguiente/i }),
    );

    await waitFor(() => {
      expect(screen.getByText('Page 2 Guest')).toBeInTheDocument();
    });

    // Any request fired synchronously by the page-reset-on-type is allowed to
    // happen here — it is NOT part of what this test measures.
    mockGuestsApi.search.mockResolvedValue(
      page1Result({ data: [makeGuest({ id: 'guest-3', name: 'John Match' })], total: 1 }),
    );

    const input = screen.getByPlaceholderText(/buscar/i);
    fireEvent.change(input, { target: { value: 'john' } });

    // Clear right after typing (before the debounce settles) so we measure
    // ONLY what happens once the debounce actually settles.
    mockGuestsApi.search.mockClear();

    await act(async () => {
      jest.advanceTimersByTime(300);
      await Promise.resolve();
    });

    expect(mockGuestsApi.search).toHaveBeenCalledTimes(1);
    expect(mockGuestsApi.search).toHaveBeenCalledWith('event-1', {
      search: 'john',
      page: 1,
      limit: 10,
    });
  });

  it('discards a stale in-flight response when a newer search resolves first', async () => {
    mockEventsApi.findAll.mockResolvedValueOnce([mockEvent]);
    mockGuestsApi.search.mockResolvedValueOnce(page1Result());

    renderPage();

    await waitFor(() => {
      expect(screen.getByText('Ana García')).toBeInTheDocument();
    });

    let resolveStale: (value: PaginatedResult<Guest>) => void = () => {};
    const stalePromise = new Promise<PaginatedResult<Guest>>((resolve) => {
      resolveStale = resolve;
    });

    // First keystroke ("jo") — in-flight, will resolve LATE.
    mockGuestsApi.search.mockImplementationOnce(() => stalePromise);
    const input = screen.getByPlaceholderText(/buscar/i);
    fireEvent.change(input, { target: { value: 'jo' } });
    await act(async () => {
      jest.advanceTimersByTime(300);
      await Promise.resolve();
    });

    // Second keystroke ("john") — resolves FIRST (before "jo" settles).
    mockGuestsApi.search.mockResolvedValueOnce(
      page1Result({ data: [makeGuest({ id: 'guest-john', name: 'John Result' })], total: 1 }),
    );
    fireEvent.change(input, { target: { value: 'john' } });
    await act(async () => {
      jest.advanceTimersByTime(300);
      await Promise.resolve();
    });

    await waitFor(() => {
      expect(screen.getByText('John Result')).toBeInTheDocument();
    });

    // Now let the stale "jo" response resolve — it must be discarded.
    await act(async () => {
      resolveStale(
        page1Result({ data: [makeGuest({ id: 'guest-jo', name: 'Jo Stale Result' })], total: 1 }),
      );
      await Promise.resolve();
    });

    expect(screen.queryByText('Jo Stale Result')).not.toBeInTheDocument();
    expect(screen.getByText('John Result')).toBeInTheDocument();
  });

  it('preserves manual selection across page navigation', async () => {
    mockEventsApi.findAll.mockResolvedValueOnce([mockEvent]);
    mockGuestsApi.search.mockResolvedValueOnce(
      page1Result({ data: [makeGuest()], total: 37 }),
    );

    renderPage();

    await waitFor(() => {
      expect(screen.getByText('Ana García')).toBeInTheDocument();
    });

    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    // Select the guest on page 1.
    await user.click(screen.getByLabelText('Seleccionar Ana García'));

    mockGuestsApi.search.mockResolvedValueOnce(
      page1Result({ data: [makeGuest({ id: 'guest-2', name: 'Page 2 Guest' })], total: 37 }),
    );
    await user.click(screen.getByRole('button', { name: /siguiente/i }));

    await waitFor(() => {
      expect(screen.getByText('Page 2 Guest')).toBeInTheDocument();
    });

    mockGuestsApi.search.mockResolvedValueOnce(
      page1Result({ data: [makeGuest()], total: 37 }),
    );
    await user.click(screen.getByRole('button', { name: /anterior/i }));

    await waitFor(() => {
      expect(screen.getByText('Ana García')).toBeInTheDocument();
    });

    const checkbox = screen.getByLabelText('Seleccionar Ana García') as HTMLInputElement;
    expect(checkbox.checked).toBe(true);
  });

  it('select-all-matching calls guestsApi.searchIds and merges all matching ids into the selection', async () => {
    mockEventsApi.findAll.mockResolvedValueOnce([mockEvent]);
    mockGuestsApi.search.mockResolvedValueOnce(
      page1Result({ data: [makeGuest()], total: 37 }),
    );

    renderPage();

    await waitFor(() => {
      expect(screen.getByText('Ana García')).toBeInTheDocument();
    });

    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    // Select the header checkbox — selects everyone on the current page.
    await user.click(screen.getByLabelText(/seleccionar todos/i));

    // Banner should appear since 37 > 1 (current page size).
    const banner = await screen.findByRole('button', { name: /seleccionar.*37.*coinciden/i });

    const allIds = Array.from({ length: 37 }, (_, i) => `guest-${i}`);
    mockGuestsApi.searchIds.mockResolvedValueOnce(allIds);

    await user.click(banner);

    expect(mockGuestsApi.searchIds).toHaveBeenCalledWith('event-1', undefined);

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: /notificar seleccionados \(37\)/i }),
      ).toBeInTheDocument();
    });
  });

  it('discards a stale select-all-matching response if the search changes before it resolves (T-fix-3)', async () => {
    mockEventsApi.findAll.mockResolvedValueOnce([mockEvent]);
    mockGuestsApi.search.mockResolvedValueOnce(
      page1Result({ data: [makeGuest()], total: 37 }),
    );

    renderPage();

    await waitFor(() => {
      expect(screen.getByText('Ana García')).toBeInTheDocument();
    });

    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    // Select the header checkbox for the CURRENT (empty) filter.
    await user.click(screen.getByLabelText(/seleccionar todos/i));
    const banner = await screen.findByRole('button', { name: /seleccionar.*37.*coinciden/i });

    // "select all matching" for the empty filter is triggered but deliberately
    // left UNRESOLVED — the user changes the search before it comes back.
    let resolveIds: (ids: string[]) => void = () => {};
    const idsPromise = new Promise<string[]>((resolve) => {
      resolveIds = resolve;
    });
    mockGuestsApi.searchIds.mockImplementationOnce(() => idsPromise);

    await user.click(banner);
    expect(mockGuestsApi.searchIds).toHaveBeenCalledWith('event-1', undefined);

    // The filter changes BEFORE the stale searchIds promise resolves.
    mockGuestsApi.search.mockResolvedValueOnce(
      page1Result({ data: [makeGuest({ id: 'guest-x', name: 'X Guest' })], total: 1 }),
    );
    fireEvent.change(screen.getByPlaceholderText(/buscar/i), { target: { value: 'x' } });
    await act(async () => {
      jest.advanceTimersByTime(300);
      await Promise.resolve();
    });
    await waitFor(() => {
      expect(screen.getByText('X Guest')).toBeInTheDocument();
    });

    // Now the STALE searchIds response for the OLD ("") filter finally arrives.
    await act(async () => {
      resolveIds(Array.from({ length: 37 }, (_, i) => `guest-${i}`));
      await Promise.resolve();
    });

    // The stale 37 ids must NOT have been merged into the selection.
    expect(
      screen.queryByRole('button', { name: /notificar seleccionados \(37\)/i }),
    ).not.toBeInTheDocument();
  });

  it('notify-all and notify-pending forward the active search term', async () => {
    mockEventsApi.findAll.mockResolvedValueOnce([mockEvent]);
    mockGuestsApi.search.mockResolvedValueOnce(page1Result());
    mockGuestsApi.notifyAll.mockResolvedValueOnce({
      status: 'mock',
      pending: true,
      notifiedCount: 1,
      recipients: [],
    });

    renderPage();

    await waitFor(() => {
      expect(screen.getByText('Ana García')).toBeInTheDocument();
    });

    mockGuestsApi.search.mockResolvedValueOnce(
      page1Result({ data: [makeGuest({ name: 'John Match' })], total: 1 }),
    );

    const input = screen.getByPlaceholderText(/buscar/i);
    fireEvent.change(input, { target: { value: 'john' } });

    await act(async () => {
      jest.advanceTimersByTime(300);
      await Promise.resolve();
    });

    await waitFor(() => {
      expect(screen.getByText('John Match')).toBeInTheDocument();
    });

    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.click(screen.getByRole('button', { name: /^notificar todos$/i }));

    expect(mockGuestsApi.notifyAll).toHaveBeenCalledWith('event-1', 'john');
  });
});
