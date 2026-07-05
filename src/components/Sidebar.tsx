'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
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

export default function Sidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  return (
    <aside className="flex h-screen w-56 flex-col border-r border-gray-200 bg-white px-4 py-6">
      <div className="mb-8">
        <span className="text-lg font-bold text-rose-600">Invitae</span>
      </div>

      <nav className="flex flex-col gap-1">
        {NAV_ITEMS.map(({ label, href }) => {
          const isActive = pathname === href;

          return (
            <Link
              key={href}
              href={href}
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
