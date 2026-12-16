'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSelectedEvent } from '@/contexts/SelectedEventContext';
import { invitationApi } from '@/lib/api';
import {
  buildPreviewUrl,
  PREVIEW_DRAFT_MESSAGE,
  PREVIEW_READY_MESSAGE,
  SHOW_SECTION_MESSAGE,
} from '@/lib/invitation';
import { queryKeys } from '@/lib/liveQuery';
import type { Invitation } from '@/types';
import InvitationEditor from './InvitationEditor';
import InvitationWizard from './InvitationWizard';

const SAVED_MESSAGE_MS = 3000;

export default function InvitacionPage() {
  const queryClient = useQueryClient();
  const previewRef = useRef<HTMLIFrameElement>(null);

  const { event, isPending: eventsPending } = useSelectedEvent();
  const eventId = event?.id ?? '';
  const previewUrl = event ? buildPreviewUrl(event.slug) : null;

  // The preview renders the saved invitation until it gets a draft; after a
  // save the editor remounts with the stored copy, which is sent the same way.
  // Tagged with its event so a switched preview never gets the previous
  // event's draft while the new invitation is still loading.
  const draftRef = useRef<{ eventId: string; draft: Invitation } | null>(null);
  const postToPreview = useCallback(
    (message: object) => {
      if (!previewUrl) return;
      previewRef.current?.contentWindow?.postMessage(message, new URL(previewUrl).origin);
    },
    [previewUrl],
  );
  const previewDraft = useCallback(
    (draft: Invitation) => {
      draftRef.current = { eventId, draft };
      postToPreview({ type: PREVIEW_DRAFT_MESSAGE, invitation: draft });
    },
    [eventId, postToPreview],
  );

  // A (re)loaded preview missed earlier drafts: resend the current one.
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.source !== previewRef.current?.contentWindow || e.data?.type !== PREVIEW_READY_MESSAGE) return;
      const current = draftRef.current;
      if (current?.eventId === eventId) {
        postToPreview({ type: PREVIEW_DRAFT_MESSAGE, invitation: current.draft });
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [eventId, postToPreview]);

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

  // Loaded up front so the editor can tell whether the draft already is the
  // original design. Never polled: it only appears with the first save.
  const { data: original } = useQuery({
    queryKey: queryKeys.invitationOriginal(eventId),
    queryFn: () => invitationApi.getOriginal(eventId),
    enabled: !!event,
    retry: false,
    refetchOnWindowFocus: false,
  });

  // Held here, not in the editor: the editor remounts with the refetched copy
  // right after a save, which would drop its own state.
  const [savedVisible, setSavedVisible] = useState(false);
  const savedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => clearTimeout(savedTimer.current ?? undefined), []);

  const save = useMutation({
    mutationFn: (draft: Invitation) => invitationApi.save(eventId, draft),
    onMutate: () => setSavedVisible(false),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.invitation(eventId) });
      // The first save also becomes the original (wizard publish).
      queryClient.invalidateQueries({ queryKey: queryKeys.invitationOriginal(eventId) });
      setSavedVisible(true);
      clearTimeout(savedTimer.current ?? undefined);
      savedTimer.current = setTimeout(() => setSavedVisible(false), SAVED_MESSAGE_MS);
    },
  });

  if (eventsPending) {
    return <p className="p-8 text-gray-500">Cargando...</p>;
  }

  if (!event || !previewUrl) {
    return <p className="p-8 text-gray-500">No tienes ningún evento asignado.</p>;
  }

  const showSection = (anchor: string) => {
    previewRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    postToPreview({ type: SHOW_SECTION_MESSAGE, anchor });
  };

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
            <InvitationWizard
              key={eventId}
              event={event}
              publishing={save.isPending}
              publishError={save.error ? save.error.message : null}
              onPublish={(draft) => save.mutate(draft)}
              onDraftChange={previewDraft}
            />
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
              saved={savedVisible}
              saveError={save.error ? save.error.message : null}
              onSave={(draft) => save.mutate(draft)}
              original={original ?? null}
              onViewSection={showSection}
              onDraftChange={previewDraft}
            />
          )}
        </div>

        <div className="xl:sticky xl:top-6 xl:self-start">
          <p className="mb-2 text-xs font-medium text-gray-500">Vista previa (lo que ven tus invitados)</p>
          <iframe
            ref={previewRef}
            key={event.slug}
            title="Vista previa de la invitación"
            src={previewUrl}
            className="h-[760px] w-full rounded-2xl bg-white shadow-sm ring-1 ring-gray-200"
          />
        </div>
      </div>
    </div>
  );
}
