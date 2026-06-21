'use client';

import { useState } from 'react';
import { guestsApi } from '@/lib/api';
import type { Guest } from '@/types';
import DeleteConfirmDialog from './DeleteConfirmDialog';

interface Props {
  eventId: string;
  guests: Guest[];
  onGuestDeleted: (guestId: string) => void;
}

export default function GuestList({ eventId, guests, onGuestDeleted }: Props) {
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
              <th className="px-4 py-3 text-left font-medium text-gray-600">Name</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Email</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Phone</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 bg-white">
            {guests.map((guest) => (
              <tr key={guest.id}>
                <td className="px-4 py-3 font-medium text-gray-900">{guest.name}</td>
                <td className="px-4 py-3 text-gray-600">{guest.email ?? '—'}</td>
                <td className="px-4 py-3 text-gray-600">{guest.phone || '—'}</td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => setPendingDelete(guest)}
                    className="rounded-lg px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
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
