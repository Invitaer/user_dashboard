'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { eventsApi } from '@/lib/api';
import type { Event } from '@/types';

export default function OverviewPage() {
  const router = useRouter();
  const [event, setEvent] = useState<Event | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    eventsApi
      .findAll()
      .then((events) => {
        if (events.length === 0) {
          router.replace('/events/new');
        } else {
          setEvent(events[0]);
        }
      })
      .catch((err: Error) => {
        setError(err.message ?? 'Failed to load event');
      })
      .finally(() => setLoading(false));
  }, [router]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-gray-500">Loading...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <div role="alert" className="rounded-xl bg-red-50 px-6 py-4 text-red-700">
          <p className="font-semibold">Failed to load event</p>
          <p className="mt-1 text-sm">{error}</p>
        </div>
      </div>
    );
  }

  if (!event) return null;

  const formattedDate = new Date(event.date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <main className="min-h-screen bg-gradient-to-br from-rose-50 to-pink-50 p-6">
      <div className="mx-auto max-w-xl">
        <h1 className="mb-6 text-2xl font-bold text-gray-900">Your Event</h1>

        <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">{event.name}</h2>

          <dl className="mt-4 space-y-3">
            <div className="flex justify-between">
              <dt className="text-sm font-medium text-gray-500">Date</dt>
              <dd className="text-sm text-gray-900">{formattedDate}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-sm font-medium text-gray-500">Type</dt>
              <dd className="text-sm capitalize text-gray-900">
                {event.eventType.replace('_', ' ')}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-sm font-medium text-gray-500">Slug</dt>
              <dd className="text-sm font-mono text-gray-900">{event.slug}</dd>
            </div>
            {event.location && (
              <div className="flex justify-between">
                <dt className="text-sm font-medium text-gray-500">Location</dt>
                <dd className="text-sm text-gray-900">{event.location}</dd>
              </div>
            )}
          </dl>

          <div className="mt-6 flex gap-3">
            <a
              href="/dashboard/guests"
              className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
            >
              Manage Guests
            </a>
          </div>
        </div>
      </div>
    </main>
  );
}
