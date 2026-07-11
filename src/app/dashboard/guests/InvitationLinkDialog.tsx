'use client';

import { useState } from 'react';

interface Props {
  guestName: string;
  url: string;
  onClose: () => void;
}

export default function InvitationLinkDialog({ guestName, url, onClose }: Props) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Link de invitación de ${guestName}`}
    >
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <h3 className="text-lg font-semibold text-gray-900">
          Link de invitación
        </h3>
        <p className="mt-1 text-sm text-gray-500">
          Invitación personalizada de {guestName}.
        </p>

        <input
          readOnly
          value={url}
          onFocus={(e) => e.currentTarget.select()}
          aria-label="URL de la invitación"
          className="mt-4 w-full rounded-lg border border-gray-300 bg-gray-50 px-3 py-2 text-sm text-gray-700"
        />

        <div className="mt-4 flex items-center justify-end gap-2">
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            className="rounded-lg px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100"
          >
            Abrir
          </a>
          <button
            type="button"
            onClick={handleCopy}
            className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700"
          >
            {copied ? 'Copiado ✓' : 'Copiar'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
