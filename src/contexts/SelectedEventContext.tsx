'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { eventsApi } from '@/lib/api';
import { queryKeys } from '@/lib/liveQuery';

export const SELECTED_EVENT_STORAGE_KEY = 'invitae.selectedEventId';

interface SelectedEventContextValue {
  selectedId: string | null;
  selectEvent: (id: string) => void;
}

// Without a provider every page falls back to the first event, which is what
// the dashboard did before the "Mis Eventos" checkout existed.
const SelectedEventContext = createContext<SelectedEventContextValue>({
  selectedId: null,
  selectEvent: () => {},
});

export function SelectedEventProvider({ children }: { children: React.ReactNode }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Read after mount: localStorage does not exist during the server render.
  useEffect(() => {
    setSelectedId(window.localStorage.getItem(SELECTED_EVENT_STORAGE_KEY));
  }, []);

  const selectEvent = useCallback((id: string) => {
    window.localStorage.setItem(SELECTED_EVENT_STORAGE_KEY, id);
    setSelectedId(id);
  }, []);

  return (
    <SelectedEventContext.Provider value={{ selectedId, selectEvent }}>
      {children}
    </SelectedEventContext.Provider>
  );
}

/**
 * The event every dashboard section works on: the one checked out in
 * "Mis Eventos", or the first assigned event when none (or one the user no
 * longer belongs to) was remembered.
 */
export function useSelectedEvent() {
  const { selectedId, selectEvent } = useContext(SelectedEventContext);

  // Not polled: the event itself only changes from this app, so window focus
  // (configured globally) is enough to pick up an edit made elsewhere.
  const { data: events, isPending, error } = useQuery({
    queryKey: queryKeys.events,
    queryFn: () => eventsApi.findAll(),
  });

  const event = events?.find((e) => e.id === selectedId) ?? events?.[0] ?? null;

  return { events, event, isPending, error, selectedId, selectEvent };
}
