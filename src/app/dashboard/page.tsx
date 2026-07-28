'use client';

import StatCard from '@/components/StatCard';
import { eventsApi } from '@/lib/api';
import { LIVE_REFETCH_INTERVAL_MS, queryKeys } from '@/lib/liveQuery';
import { useGuestRsvpStream } from '@/hooks/useGuestRsvpStream';
import { useQuery } from '@tanstack/react-query';

export default function DashboardPage() {
  // Not polled: the event itself only changes from this app, so window focus
  // (configured globally) is enough to pick up an edit made elsewhere.
  const { data: events, isPending: eventsLoading } = useQuery({
    queryKey: queryKeys.events,
    queryFn: () => eventsApi.findAll(),
  });

  const event = events?.[0] ?? null;

  // RSVP counts move when a guest confirms from their own phone, which produces
  // no focus or navigation event here. The SSE stream below pushes those the
  // instant they happen; the interval is only the fallback. See liveQuery.ts.
  const { data: stats } = useQuery({
    queryKey: queryKeys.eventStats(event?.id ?? ''),
    queryFn: () => eventsApi.getStats(event!.id),
    enabled: !!event,
    refetchInterval: LIVE_REFETCH_INTERVAL_MS,
  });

  useGuestRsvpStream(event?.id ?? null);

  if (eventsLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <p className="text-gray-500">Cargando...</p>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="p-8">
        <p className="text-gray-500">No tienes ningún evento asignado.</p>
      </div>
    );
  }

  const formattedDate = new Date(event.date).toLocaleDateString('es-AR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="p-6">
      <h1 className="mb-6 text-2xl font-bold text-gray-900">Mi Evento</h1>

      {/* Event card */}
      <div className="mb-8 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-200">
        <h2 className="text-xl font-semibold text-gray-900">{event.name}</h2>
        <dl className="mt-4 space-y-2">
          <div className="flex justify-between">
            <dt className="text-sm font-medium text-gray-500">Slug</dt>
            <dd className="text-sm font-mono text-gray-900">{event.slug}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-sm font-medium text-gray-500">Fecha</dt>
            <dd className="text-sm text-gray-900">{formattedDate}</dd>
          </div>
        </dl>
      </div>

      {/* Stats grid */}
      {stats && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          <StatCard label="Total" value={stats.total} />
          <StatCard label="Notificados" value={stats.notified} />
          <StatCard label="No Confirmados" value={stats.notConfirmed} />
          <StatCard label="Aceptaron" value={stats.accepted} />
          <StatCard label="No Aceptaron" value={stats.notAccepted} />
        </div>
      )}
    </div>
  );
}
