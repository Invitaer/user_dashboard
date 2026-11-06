'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSelectedEvent } from '@/contexts/SelectedEventContext';
import { invitationApi } from '@/lib/api';
import { buildPreviewUrl } from '@/lib/invitation';
import { queryKeys } from '@/lib/liveQuery';
import type { Invitation } from '@/types';
import InvitationEditor from './InvitationEditor';

export default function InvitacionPage() {
  const queryClient = useQueryClient();
  // Bumped after each save: remounting the iframe reloads the public page.
  const [previewVersion, setPreviewVersion] = useState(0);

  const { event, isPending: eventsPending } = useSelectedEvent();
  const eventId = event?.id ?? '';

  const {
    data: invitation,
    error: invitationError,
    isPending: invitationPending,
    dataUpdatedAt,
  } = useQuery({
    queryKey: queryKeys.invitation(eventId),
    queryFn: () => invitationApi.get(eventId),
    enabled: !!event,
    // The editor holds a local draft; a background refetch must not reset it.
    refetchOnWindowFocus: false,
  });

  const save = useMutation({
    mutationFn: (draft: Invitation) => invitationApi.save(eventId, draft),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.invitation(eventId) });
      setPreviewVersion((v) => v + 1);
    },
  });

  if (eventsPending) {
    return <p className="p-8 text-gray-500">Cargando...</p>;
  }

  if (!event) {
    return <p className="p-8 text-gray-500">No tienes ningún evento asignado.</p>;
  }

  const notPublished = (invitationError as { status?: number } | null)?.status === 404;

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Invitación</h1>
        <p className="mt-1 text-sm text-gray-500">
          {event.name} — <span className="font-mono">{event.slug}</span>
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
        <div>
          {invitationPending && !invitationError && (
            <p className="text-gray-500">Cargando invitación...</p>
          )}
          {notPublished && (
            <p className="rounded-2xl bg-white p-6 text-sm text-gray-600 shadow-sm ring-1 ring-gray-200">
              Esta invitación aún no tiene contenido publicado.
            </p>
          )}
          {invitationError && !notPublished && (
            <p role="alert" className="text-sm text-red-600">
              {(invitationError as Error).message}
            </p>
          )}
          {invitation && (
            <InvitationEditor
              // A fresh server copy (another event, or the saved result) restarts the draft.
              key={`${eventId}-${dataUpdatedAt}`}
              invitation={invitation}
              saving={save.isPending}
              saved={save.isSuccess}
              saveError={save.error ? save.error.message : null}
              onSave={(draft) => save.mutate(draft)}
            />
          )}
        </div>

        <div className="xl:sticky xl:top-6 xl:self-start">
          <p className="mb-2 text-xs font-medium text-gray-500">Vista previa (lo que ven tus invitados)</p>
          <iframe
            key={`${event.slug}-${previewVersion}`}
            title="Vista previa de la invitación"
            src={buildPreviewUrl(event.slug)}
            className="h-[760px] w-full rounded-2xl bg-white shadow-sm ring-1 ring-gray-200"
          />
        </div>
      </div>
    </div>
  );
}
