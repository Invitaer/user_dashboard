'use client';

import { useEffect, useState } from 'react';
import InvitationGate from '@/components/InvitationGate';
import Sidebar from '@/components/Sidebar';
import { SelectedEventProvider, useSelectedEvent } from '@/contexts/SelectedEventContext';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <SelectedEventProvider>
      <DashboardShell>{children}</DashboardShell>
    </SelectedEventProvider>
  );
}

function DashboardShell({ children }: { children: React.ReactNode }) {
  // Hidden by default so mobile starts closed; a mount effect opens it on
  // desktop widths, where a persistent sidebar is expected.
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (window.matchMedia('(min-width: 768px)').matches) {
      setSidebarOpen(true);
    }
  }, []);

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* Mobile backdrop — tap to dismiss the off-canvas drawer. */}
      {sidebarOpen && (
        <div
          aria-hidden
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-black/40 md:hidden"
        />
      )}

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex items-center gap-3 border-b border-gray-200 bg-white px-4 py-3">
          <button
            type="button"
            onClick={() => setSidebarOpen((open) => !open)}
            aria-label={sidebarOpen ? 'Ocultar menú' : 'Mostrar menú'}
            aria-expanded={sidebarOpen}
            className="rounded-lg p-2 text-gray-600 hover:bg-gray-100"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <span className="text-base font-bold text-rose-600 md:hidden">Invitae</span>
        </header>

        <EventScopedMain>{children}</EventScopedMain>
      </div>
    </div>
  );
}

// Keyed by the checked-out event so page-local state (guest page, selected
// guests, the invitation draft) never carries over to another event.
function EventScopedMain({ children }: { children: React.ReactNode }) {
  const { selectedId } = useSelectedEvent();

  return (
    <main key={selectedId ?? 'default'} className="flex-1 overflow-y-auto">
      <InvitationGate>{children}</InvitationGate>
    </main>
  );
}
