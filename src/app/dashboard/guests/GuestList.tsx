'use client';

import { useState } from 'react';
import { guestsApi } from '@/lib/api';
import type { Guest } from '@/types';
import { RsvpStatus } from '@/types';
import DeleteConfirmDialog from './DeleteConfirmDialog';

const rsvpBadge: Record<RsvpStatus, { label: string; className: string }> = {
  [RsvpStatus.ACCEPTED]: {
    label: 'Confirmada',
    className: 'bg-green-100 text-green-800',
  },
  [RsvpStatus.DECLINED]: {
    label: 'No asistirá',
    className: 'bg-red-100 text-red-700',
  },
  [RsvpStatus.PENDING]: {
    label: 'Pendiente',
    className: 'bg-yellow-100 text-yellow-800',
  },
};

interface Props {
  eventId: string;
  guests: Guest[];
  onGuestDeleted: (guestId: string) => void;
  onEdit: (guest: Guest) => void;
}

export default function GuestList({ eventId, guests, onGuestDeleted, onEdit }: Props) {
  const [pendingDelete, setPendingDelete] = useState<Guest | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDeleteConfirm = async () => {
    if (!pendingDelete) return;
    setIsDeleting(true);
    try {
      await guestsApi.remove(eventId, pendingDelete.id);
      onGuestDeleted(pendingDelete.id);
    } finally {
      setIsDeleting(false);
      setPendingDelete(null);
    }
  };

  if (guests.length === 0) {
    return (
      <p className="py-6 text-center text-sm text-gray-500">
        No guests yet. Add your first guest below.
      </p>
    );
  }

  return (
    <>
      <div className="overflow-x-auto rounded-xl ring-1 ring-gray-200">
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Nombre</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Email</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Teléfono</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Estado</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 bg-white">
            {guests.map((guest) => {
              const badge = rsvpBadge[guest.rsvpStatus];
              return (
                <tr key={guest.id}>
                  <td className="px-4 py-3 font-medium text-gray-900">{guest.name}</td>
                  <td className="px-4 py-3 text-gray-600">{guest.email ?? '—'}</td>
                  <td className="px-4 py-3 text-gray-600">{guest.phone || '—'}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${badge.className}`}
                    >
                      {badge.label}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => onEdit(guest)}
                      className="mr-2 rounded-lg px-3 py-1.5 text-xs font-medium text-blue-600 hover:bg-blue-50"
                      aria-label={`Editar ${guest.name}`}
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingDelete(guest)}
                      className="rounded-lg px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                    >
                      Eliminar
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {pendingDelete && (
        <DeleteConfirmDialog
          guestName={pendingDelete.name}
          onConfirm={isDeleting ? () => {} : handleDeleteConfirm}
          onCancel={() => setPendingDelete(null)}
        />
      )}
    </>
  );
}
