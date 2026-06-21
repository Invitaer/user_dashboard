'use client';

import { useEffect, useState, useCallback } from 'react';
import { eventsApi, guestsApi } from '@/lib/api';
import type { Guest } from '@/types';
import GuestList from './GuestList';
import AddGuestForm from './AddGuestForm';

const PAGE_SIZE = 20;

export default function GuestsPage() {
  const [eventId, setEventId] = useState<string | null>(null);
  const [guests, setGuests] = useState<Guest[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load event and first page of guests
  useEffect(() => {
    eventsApi
      .findAll()
      .then(async (events) => {
        if (events.length === 0) {
          setError('No event found. Please create your event first.');
          return;
        }
        const id = events[0].id;
        setEventId(id);
        const firstPage = await guestsApi.findAll(id, 1, PAGE_SIZE);
        setGuests(firstPage);
        setHasMore(firstPage.length === PAGE_SIZE);
      })
      .catch((err: Error) => setError(err.message ?? 'Failed to load guests'))
      .finally(() => setLoading(false));
  }, []);

  const loadMore = useCallback(async () => {
    if (!eventId) return;
    const nextPage = page + 1;
    const more = await guestsApi.findAll(eventId, nextPage, PAGE_SIZE);
    setGuests((prev) => [...prev, ...more]);
    setPage(nextPage);
    setHasMore(more.length === PAGE_SIZE);
  }, [eventId, page]);

  const handleGuestAdded = (guest: Guest) => {
    setGuests((prev) => [guest, ...prev]);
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
          <h1 className="text-2xl font-bold text-gray-900">Guests</h1>
          <a href="/" className="text-sm font-medium text-rose-600 hover:underline">
            ← Back to event
          </a>
        </div>

        {guests.length === 0 ? (
          <div className="mb-6 rounded-xl bg-white p-8 text-center ring-1 ring-gray-200">
            <p className="text-gray-500">No guests yet.</p>
          </div>
        ) : (
          <div className="mb-6">
            <GuestList
              eventId={eventId!}
              guests={guests}
              onGuestDeleted={handleGuestDeleted}
            />
            {hasMore && (
              <div className="mt-4 flex justify-center">
                <button
                  type="button"
                  onClick={loadMore}
                  className="rounded-lg border border-gray-300 px-6 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Load more
                </button>
              </div>
            )}
          </div>
        )}

        {eventId && (
          <AddGuestForm eventId={eventId} onGuestAdded={handleGuestAdded} />
        )}
      </div>
    </main>
  );
}
