'use client';

import { useEffect, useState, useCallback } from 'react';
import { eventsApi, guestsApi } from '@/lib/api';
import type { Guest } from '@/types';
import GuestList from './GuestList';
import GuestFormModal from './GuestFormModal';
import type { GuestFormValues } from './GuestFormModal';

export default function GuestsPage() {
  const [eventId, setEventId] = useState<string | null>(null);
  const [guests, setGuests] = useState<Guest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

        <GuestList
          eventId={eventId!}
          guests={guests}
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
    </main>
  );
}
