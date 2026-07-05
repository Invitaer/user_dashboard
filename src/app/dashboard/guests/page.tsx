'use client';

import { useEffect, useState, useCallback } from 'react';
import { eventsApi, guestsApi } from '@/lib/api';
import type { Guest, NotificationResult } from '@/types';
import GuestList from './GuestList';
import GuestFormModal from './GuestFormModal';
import type { GuestFormValues } from './GuestFormModal';
import NotifyResultDialog from './NotifyResultDialog';

type NotifyAction = 'selected' | 'all' | 'pending';

export default function GuestsPage() {
  const [eventId, setEventId] = useState<string | null>(null);
  const [guests, setGuests] = useState<Guest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Selection state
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

  // Load event and guests
  useEffect(() => {
    eventsApi
      .findAll()
      .then(async (events) => {
        if (!events || events.length === 0) {
          setError('No event found. Please create your event first.');
          return;
        }
        const id = events[0].id;
        setEventId(id);
        const list = await guestsApi.findAll(id);
        setGuests(list ?? []);
      })
      .catch((err: Error) => setError(err.message ?? 'Failed to load guests'))
      .finally(() => setLoading(false));
  }, []);

  const handleToggleSelect = useCallback((guestId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(guestId)) next.delete(guestId);
      else next.add(guestId);
      return next;
    });
  }, []);

  const handleToggleSelectAll = useCallback(
    (checked: boolean) => {
      setSelectedIds(checked ? new Set(guests.map((g) => g.id)) : new Set());
    },
    [guests],
  );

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
          result = await guestsApi.notifyAll(eventId);
        } else {
          result = await guestsApi.notifyPending(eventId);
        }
        if (result) setNotifyResult({ title, result });
      } catch (err) {
        setNotifyError((err as Error).message ?? 'No se pudo notificar');
      } finally {
        setNotifying(null);
      }
    },
    [eventId, selectedIds],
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
        const updated = await guestsApi.update(eventId, editingGuest.id, values);
        if (updated) {
          setGuests((prev) => prev.map((g) => (g.id === updated.id ? updated : g)));
        }
      } else {
        const created = await guestsApi.create(eventId, values);
        if (created) {
          setGuests((prev) => [created, ...prev]);
        }
      }
      setModalOpen(false);
      setEditingGuest(null);
    } finally {
      setModalLoading(false);
    }
  };

  const handleGuestDeleted = (guestId: string) => {
    setGuests((prev) => prev.filter((g) => g.id !== guestId));
    setSelectedIds((prev) => {
      if (!prev.has(guestId)) return prev;
      const next = new Set(prev);
      next.delete(guestId);
      return next;
    });
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-gray-500">Loading guests...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <div role="alert" className="rounded-xl bg-red-50 px-6 py-4 text-red-700">
          {error}
        </div>
      </div>
    );
  }

  const selectedCount = selectedIds.size;
  const busy = notifying !== null;

  return (
    <main className="min-h-screen bg-gradient-to-br from-rose-50 to-pink-50 p-6">
      <div className="mx-auto max-w-3xl">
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

        <GuestList
          eventId={eventId!}
          guests={guests}
          selectedIds={selectedIds}
          onToggleSelect={handleToggleSelect}
          onToggleSelectAll={handleToggleSelectAll}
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
