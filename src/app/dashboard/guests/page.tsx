'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { eventsApi, guestsApi } from '@/lib/api';
import { useDebounce } from '@/hooks/useDebounce';
import { useGuestRsvpStream } from '@/hooks/useGuestRsvpStream';
import { LIVE_REFETCH_INTERVAL_MS, queryKeys } from '@/lib/liveQuery';
import type { Guest, NotificationResult } from '@/types';
import GuestList from './GuestList';
import GuestFormModal from './GuestFormModal';
import type { GuestFormValues } from './GuestFormModal';
import NotifyResultDialog from './NotifyResultDialog';
import PaginationControls from './PaginationControls';

type NotifyAction = 'selected' | 'all' | 'pending';

export default function GuestsPage() {
  const queryClient = useQueryClient();

  // Search + pagination state
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  // Selection state — persists by id across pages and filter changes
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Notification state
  const [notifying, setNotifying] = useState<NotifyAction | null>(null);
  const [notifyError, setNotifyError] = useState<string | null>(null);
  const [notifyResult, setNotifyResult] = useState<{
    title: string;
    result: NotificationResult;
  } | null>(null);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingGuest, setEditingGuest] = useState<Guest | null>(null);
  const [modalLoading, setModalLoading] = useState(false);

  // Shares the ['events'] cache entry with /dashboard, so moving between the
  // two routes doesn't re-fetch the event twice.
  const {
    data: events,
    isPending: eventsPending,
    error: eventsError,
  } = useQuery({
    queryKey: queryKeys.events,
    queryFn: () => eventsApi.findAll(),
  });

  const event = events?.[0] ?? null;
  const eventId = event?.id ?? null;
  const eventSlug = event?.slug ?? null;

  const searchParams = {
    search: debouncedSearch || undefined,
    page,
    limit,
  };

  // The query key carries the whole filter, so react-query — not a manual
  // `ignore` flag — is what discards out-of-order responses: a late reply for
  // an older filter lands in that filter's own cache entry, which nothing is
  // observing any more.
  const {
    data: guestPage,
    isPending: guestsPending,
    error: guestsError,
  } = useQuery({
    queryKey: queryKeys.guestPage(eventId ?? '', searchParams),
    queryFn: () => guestsApi.search(eventId!, searchParams),
    enabled: !!eventId,
    // Fallback only — the SSE stream below is what delivers a confirmation as
    // it happens. See liveQuery.ts for why focus refetching cannot cover this.
    refetchInterval: LIVE_REFETCH_INTERVAL_MS,
    // Holds the current rows on screen while the next filter/page (or a poll)
    // resolves, so a background refresh never flashes the loading screen.
    placeholderData: keepPreviousData,
  });

  const guests = guestPage?.data ?? [];
  const total = guestPage?.total ?? 0;

  useGuestRsvpStream(eventId);

  // A guest change also moves the dashboard's counters. Invalidating both keys
  // means /dashboard cannot serve stale stats when the user navigates back to
  // it, even though it isn't mounted right now.
  const invalidateGuestData = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: queryKeys.guests });
    if (eventId) {
      queryClient.invalidateQueries({ queryKey: queryKeys.eventStats(eventId) });
    }
  }, [queryClient, eventId]);

  // Keep a live ref to the debounced search term — used by async handlers
  // (e.g. select-all-matching) to detect if the filter changed while an
  // in-flight request was pending, so a stale response can be discarded.
  const debouncedSearchRef = useRef(debouncedSearch);
  useEffect(() => {
    debouncedSearchRef.current = debouncedSearch;
  }, [debouncedSearch]);

  // Resets `page` to 1 SYNCHRONOUSLY (in the same render as the raw search
  // change) — not in a separate effect keyed on `debouncedSearch` — so the
  // query key only settles ONCE per settled search term instead of racing a
  // stale-page fetch against the correctly-paged one.
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
    setPage(1);
  };

  const handleLimitChange = (newLimit: number) => {
    setLimit(newLimit);
    setPage(1);
  };

  const handleToggleSelect = useCallback((guestId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(guestId)) next.delete(guestId);
      else next.add(guestId);
      return next;
    });
  }, []);

  // Toggles selection of the CURRENT PAGE's guests only.
  const handleToggleSelectAll = useCallback(
    (checked: boolean) => {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        for (const g of guests) {
          if (checked) next.add(g.id);
          else next.delete(g.id);
        }
        return next;
      });
    },
    [guests],
  );

  // Gmail-style: select every guest matching the active filter, across all pages.
  // Stale guard: if the search term changes between the click and the
  // response arriving, the (now-stale) matching ids for the OLD filter are
  // discarded instead of being merged into the selection.
  const handleSelectAllMatching = useCallback(async () => {
    if (!eventId) return;
    const searchAtClick = debouncedSearch;
    const ids = await guestsApi.searchIds(eventId, searchAtClick || undefined);
    if (debouncedSearchRef.current !== searchAtClick) return;
    setSelectedIds((prev) => {
      const next = new Set(prev);
      (ids ?? []).forEach((id) => next.add(id));
      return next;
    });
  }, [eventId, debouncedSearch]);

  const runNotify = useCallback(
    async (action: NotifyAction, title: string) => {
      if (!eventId) return;
      setNotifying(action);
      setNotifyError(null);
      try {
        let result: NotificationResult;
        if (action === 'selected') {
          result = await guestsApi.notifySelected(eventId, [...selectedIds]);
        } else if (action === 'all') {
          result = await guestsApi.notifyAll(eventId, debouncedSearch || undefined);
        } else {
          result = await guestsApi.notifyPending(eventId, debouncedSearch || undefined);
        }
        if (result) setNotifyResult({ title, result });
        // Notifying flips `invitationSent`, which the dashboard counts as
        // "Notificados".
        invalidateGuestData();
      } catch (err) {
        setNotifyError((err as Error).message ?? 'No se pudo notificar');
      } finally {
        setNotifying(null);
      }
    },
    [eventId, selectedIds, debouncedSearch, invalidateGuestData],
  );

  const handleOpenCreate = () => {
    setEditingGuest(null);
    setModalOpen(true);
  };

  const handleOpenEdit = useCallback((guest: Guest) => {
    setEditingGuest(guest);
    setModalOpen(true);
  }, []);

  const handleModalClose = () => {
    setModalOpen(false);
    setEditingGuest(null);
  };

  const handleModalSubmit = async (values: GuestFormValues) => {
    if (!eventId) return;
    setModalLoading(true);
    try {
      if (editingGuest) {
        await guestsApi.update(eventId, editingGuest.id, values);
      } else {
        await guestsApi.create(eventId, values);
      }
      // Invalidate instead of splicing locally: a new or edited guest may not
      // even match the active filter, and `total`/page contents can only be
      // known server-side.
      invalidateGuestData();
      setModalOpen(false);
      setEditingGuest(null);
    } finally {
      setModalLoading(false);
    }
  };

  const handleGuestDeleted = (guestId: string) => {
    setSelectedIds((prev) => {
      if (!prev.has(guestId)) return prev;
      const next = new Set(prev);
      next.delete(guestId);
      return next;
    });
    invalidateGuestData();
  };

  // `guestsPending` is only true on the very first load — `keepPreviousData`
  // keeps it false for polls and filter changes, so this screen never replaces
  // an already-rendered list.
  if (eventsPending || (eventId !== null && guestsPending)) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-gray-500">Loading guests...</p>
      </div>
    );
  }

  // Single early return rather than a computed `error` string: it is what
  // narrows `eventId` to non-null for everything below, including GuestList.
  const loadError = eventsError ?? guestsError;
  if (loadError || !eventId) {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <div role="alert" className="rounded-xl bg-red-50 px-6 py-4 text-red-700">
          {loadError
            ? (loadError.message ?? 'Failed to load guests')
            : 'No event found. Please create your event first.'}
        </div>
      </div>
    );
  }

  const selectedCount = selectedIds.size;
  const busy = notifying !== null;

  return (
    <main className="min-h-screen bg-gradient-to-br from-rose-50 to-pink-50 p-4 sm:p-6">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-900">Invitados</h1>
          <button
            type="button"
            onClick={handleOpenCreate}
            className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
          >
            Nuevo invitado
          </button>
        </div>

        <div className="mb-4">
          <input
            type="search"
            value={search}
            onChange={handleSearchChange}
            placeholder="Buscar por nombre, email o teléfono…"
            aria-label="Buscar invitados"
            className="w-full rounded-lg border border-gray-300 px-4 py-2 text-sm focus:border-rose-500 focus:ring-rose-500"
          />
        </div>

        {/* Notify toolbar */}
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => runNotify('selected', 'Notificar seleccionados')}
            disabled={busy || selectedCount === 0}
            className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
          >
            {notifying === 'selected'
              ? 'Notificando…'
              : `Notificar seleccionados${selectedCount ? ` (${selectedCount})` : ''}`}
          </button>
          <button
            type="button"
            onClick={() => runNotify('all', 'Notificar todos')}
            disabled={busy}
            className="rounded-lg border border-rose-600 px-4 py-2 text-sm font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50"
          >
            {notifying === 'all' ? 'Notificando…' : 'Notificar todos'}
          </button>
          <button
            type="button"
            onClick={() => runNotify('pending', 'Notificar pendientes')}
            disabled={busy}
            className="rounded-lg border border-rose-600 px-4 py-2 text-sm font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50"
          >
            {notifying === 'pending' ? 'Notificando…' : 'Notificar pendientes'}
          </button>
        </div>

        {notifyError && (
          <div
            role="alert"
            className="mb-4 rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700"
          >
            {notifyError}
          </div>
        )}

        <div className="mb-4">
          <PaginationControls
            page={page}
            limit={limit}
            total={total}
            onPageChange={setPage}
            onLimitChange={handleLimitChange}
          />
        </div>

        <GuestList
          eventId={eventId}
          slug={eventSlug ?? undefined}
          guests={guests}
          selectedIds={selectedIds}
          totalMatching={total}
          onToggleSelect={handleToggleSelect}
          onToggleSelectAll={handleToggleSelectAll}
          onSelectAllMatching={handleSelectAllMatching}
          onGuestDeleted={handleGuestDeleted}
          onEdit={handleOpenEdit}
        />
      </div>

      <GuestFormModal
        open={modalOpen}
        onClose={handleModalClose}
        onSubmit={handleModalSubmit}
        guest={editingGuest}
        loading={modalLoading}
      />

      {notifyResult && (
        <NotifyResultDialog
          title={notifyResult.title}
          result={notifyResult.result}
          onClose={() => setNotifyResult(null)}
        />
      )}
    </main>
  );
}
