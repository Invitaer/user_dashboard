'use client';

import { useState } from 'react';
import { guestsApi } from '@/lib/api';
import type { Guest } from '@/types';
import { RsvpStatus } from '@/types';
import { buildInvitationUrl } from '@/lib/invitation';
import DeleteConfirmDialog from './DeleteConfirmDialog';
import InvitationLinkDialog from './InvitationLinkDialog';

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
  /** Event slug — used to build each guest's public invitation link. */
  slug?: string;
  guests: Guest[];
  selectedIds: Set<string>;
  /** Total guests matching the active filter across ALL pages (for select-all-matching). */
  totalMatching: number;
  onToggleSelect: (guestId: string) => void;
  /** Toggles selection of the CURRENT page's guests only. */
  onToggleSelectAll: (checked: boolean) => void;
  /** Gmail-style: select every guest matching the active filter, across all pages. */
  onSelectAllMatching: () => void;
  onGuestDeleted: (guestId: string) => void;
  onEdit: (guest: Guest) => void;
}

export default function GuestList({
  eventId,
  slug,
  guests,
  selectedIds,
  totalMatching,
  onToggleSelect,
  onToggleSelectAll,
  onSelectAllMatching,
  onGuestDeleted,
  onEdit,
}: Props) {
  const [pendingDelete, setPendingDelete] = useState<Guest | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [linkGuest, setLinkGuest] = useState<Guest | null>(null);

  // Selection semantics are scoped to the CURRENT PAGE only — selectedIds may
  // also contain ids from other pages (selection persists across pages).
  const selectedOnPage = guests.filter((g) => selectedIds.has(g.id)).length;
  const allSelected = guests.length > 0 && selectedOnPage === guests.length;
  const someSelected = selectedOnPage > 0 && !allSelected;
  const showSelectAllMatching = allSelected && totalMatching > guests.length;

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
      {showSelectAllMatching && (
        <div className="mb-2 flex items-center justify-center gap-2 rounded-lg bg-rose-50 px-4 py-2 text-sm text-rose-700">
          <span>Los {guests.length} invitados de esta página están seleccionados.</span>
          <button
            type="button"
            onClick={onSelectAllMatching}
            className="font-semibold underline hover:text-rose-900"
          >
            Seleccionar los {totalMatching} invitados que coinciden
          </button>
        </div>
      )}
      <div className="overflow-x-auto rounded-xl ring-1 ring-gray-200">
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="w-px px-4 py-3 text-left">
                <input
                  type="checkbox"
                  aria-label="Seleccionar todos"
                  className="h-4 w-4 rounded border-gray-300 text-rose-600 focus:ring-rose-500"
                  checked={allSelected}
                  ref={(el) => {
                    if (el) el.indeterminate = someSelected;
                  }}
                  onChange={(e) => onToggleSelectAll(e.target.checked)}
                />
              </th>
              <th className="w-full px-4 py-3 text-left font-medium text-gray-600">Nombre</th>
              <th className="hidden whitespace-nowrap px-4 py-3 text-left font-medium text-gray-600 md:table-cell">
                Email
              </th>
              <th className="hidden whitespace-nowrap px-4 py-3 text-left font-medium text-gray-600 sm:table-cell">
                Teléfono
              </th>
              <th className="whitespace-nowrap px-4 py-3 text-left font-medium text-gray-600">Estado</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 bg-white">
            {guests.map((guest) => {
              const badge = rsvpBadge[guest.rsvpStatus];
              const selected = selectedIds.has(guest.id);
              return (
                <tr key={guest.id} className={selected ? 'bg-rose-100' : undefined}>
                  <td className="px-4 py-3">
                    <input
                      type="checkbox"
                      aria-label={`Seleccionar ${guest.name}`}
                      className="h-4 w-4 rounded border-gray-300 text-rose-600 focus:ring-rose-500"
                      checked={selected}
                      onChange={() => onToggleSelect(guest.id)}
                    />
                  </td>
                  <td className="px-4 py-3 font-medium text-gray-900">{guest.name}</td>
                  <td className="hidden px-4 py-3 text-gray-600 md:table-cell">
                    {guest.email ?? '—'}
                  </td>
                  <td className="hidden px-4 py-3 text-gray-600 sm:table-cell">
                    {guest.phone || '—'}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${badge.className}`}
                    >
                      {badge.label}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => onEdit(guest)}
                      className="mr-2 rounded-lg px-3 py-1.5 text-xs font-medium text-blue-600 hover:bg-blue-50"
                      aria-label={`Editar ${guest.name}`}
                    >
                      Editar
                    </button>
                    {slug && (
                      <button
                        type="button"
                        onClick={() => setLinkGuest(guest)}
                        className="mr-2 rounded-lg px-3 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
                        aria-label={`Ver link de invitación de ${guest.name}`}
                      >
                        Link
                      </button>
                    )}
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

      {linkGuest && slug && (
        <InvitationLinkDialog
          guestName={linkGuest.name}
          url={buildInvitationUrl(slug, linkGuest.id)}
          onClose={() => setLinkGuest(null)}
        />
      )}
    </>
  );
}
