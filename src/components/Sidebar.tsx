'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useSelectedEvent } from '@/contexts/SelectedEventContext';
import EventSwitcher from '@/components/EventSwitcher';
import SignOutConfirmDialog from '@/components/SignOutConfirmDialog';

interface NavItem {
  label: string;
  href: string;
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Inicio', href: '/dashboard' },
  { label: 'Invitados', href: '/dashboard/guests' },
  { label: 'Invitación', href: '/dashboard/invitacion' },
];

interface Props {
  /** Controls the off-canvas drawer visibility (mobile) and desktop collapse. */
  isOpen?: boolean;
  /** Invoked to dismiss the drawer (backdrop tap, close button, mobile nav). */
  onClose?: () => void;
}

export default function Sidebar({ isOpen = true, onClose }: Props) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const { events, event, selectEvent } = useSelectedEvent();
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  // Dismiss the drawer after navigating on mobile only; on desktop the sidebar
  // stays put so it doesn't collapse on every route change.
  const handleNavClick = () => {
    if (typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches) {
      onClose?.();
    }
  };

  return (
    <aside
      className={[
        'fixed inset-y-0 left-0 z-40 flex h-screen w-64 flex-col border-r border-gray-200 bg-white px-4 py-6 transition-transform duration-200 md:static md:z-auto md:w-56 md:shrink-0',
        isOpen ? 'translate-x-0' : '-translate-x-full md:hidden',
      ].join(' ')}
    >
      <div className="mb-8 flex items-center justify-between">
        <span className="text-lg font-bold text-rose-600">Invitae</span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar menú"
          className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 md:hidden"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-5 w-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {events && events.length > 0 && (
        <>
          <EventSwitcher
            events={events}
            selectedId={event?.id ?? null}
            onSelect={selectEvent}
          />
          <hr className="my-4 border-gray-200" />
        </>
      )}

      <nav className="flex flex-col gap-1">
        {NAV_ITEMS.map(({ label, href }) => {
          const isActive = pathname === href;

          return (
            <Link
              key={href}
              href={href}
              onClick={handleNavClick}
              aria-current={isActive ? 'page' : undefined}
              className={[
                'rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-rose-50 text-rose-700'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900',
              ].join(' ')}
            >
              {label}
            </Link>
          );
        })}
      </nav>

      {user && (
        <div className="mt-auto border-t border-gray-200 pt-4">
          <p className="truncate text-sm font-medium text-gray-900">
            {user.name?.trim() ? user.name : user.email}
          </p>
          <button
            type="button"
            onClick={() => setIsConfirmOpen(true)}
            className="mt-3 rounded-lg px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50 hover:text-rose-700"
          >
            Cerrar sesión
          </button>
        </div>
      )}

      {isConfirmOpen && (
        <SignOutConfirmDialog
          onConfirm={() => {
            logout();
            setIsConfirmOpen(false);
          }}
          onCancel={() => setIsConfirmOpen(false)}
        />
      )}
    </aside>
  );
}
