'use client';

import type { NotificationResult } from '@/types';

interface Props {
  title: string;
  result: NotificationResult;
  onClose: () => void;
}

export default function NotifyResultDialog({ title, result, onClose }: Props) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="notify-result-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
    >
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl ring-1 ring-gray-200">
        <h3
          id="notify-result-title"
          className="text-lg font-semibold text-gray-900"
        >
          {title}
        </h3>
        <p className="mt-2 text-sm text-gray-600">
          Se seleccionaron{' '}
          <span className="font-semibold text-gray-900">
            {result.notifiedCount}
          </span>{' '}
          invitado{result.notifiedCount === 1 ? '' : 's'} para notificar.
        </p>

        {result.pending && (
          <p className="mt-3 rounded-lg bg-yellow-50 px-3 py-2 text-xs text-yellow-800">
            El envío real todavía está pendiente de implementar (respuesta de
            prueba).
          </p>
        )}

        {result.recipients.length > 0 && (
          <ul className="mt-3 max-h-40 space-y-1 overflow-y-auto text-sm text-gray-700">
            {result.recipients.map((r) => (
              <li key={r.id} className="flex justify-between gap-3">
                <span className="truncate">{r.name}</span>
                <span className="shrink-0 text-gray-500">{r.phone}</span>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
          >
            Entendido
          </button>
        </div>
      </div>
    </div>
  );
}
