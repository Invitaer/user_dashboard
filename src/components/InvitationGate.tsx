'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { invitationApi } from '@/lib/api';
import { canCreateInvitation } from '@/lib/invitationStarter';
import { queryKeys } from '@/lib/liveQuery';
import { useSelectedEvent } from '@/contexts/SelectedEventContext';

export const INVITATION_PATH = '/dashboard/invitacion';

/**
 * While the checked-out event has no invitation yet, every dashboard section
 * redirects to the invitation page, which then shows the creation wizard.
 * Event types without a design to create, and failures other than "not
 * created" (404), never block the dashboard.
 */
export default function InvitationGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { event } = useSelectedEvent();
  const eventId = event?.id ?? '';

  // Shares the invitation page's cache entry. Never refetched on focus: the
  // editor restarts its draft whenever this entry is refreshed.
  const { error, isPending } = useQuery({
    queryKey: queryKeys.invitation(eventId),
    queryFn: () => invitationApi.get(eventId),
    enabled: !!event,
    refetchOnWindowFocus: false,
  });

  const notCreated = (error as { status?: number } | null)?.status === 404;
  const gated = !!event && canCreateInvitation(event.eventType) && pathname !== INVITATION_PATH;
  const mustCreate = gated && notCreated;

  useEffect(() => {
    if (mustCreate) router.replace(INVITATION_PATH);
  }, [mustCreate, router]);

  if (mustCreate || (gated && isPending)) {
    return <p className="p-8 text-gray-500">Cargando...</p>;
  }

  return <>{children}</>;
}
