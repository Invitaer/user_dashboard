'use client';

interface Props {
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ResetConfirmDialog({ onConfirm, onCancel }: Props) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reset-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
    >
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl ring-1 ring-gray-200">
        <div className="flex items-start gap-3">
          <span
            aria-hidden
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-100 text-lg text-amber-600"
          >
            !
          </span>
          <div>
            <h3 id="reset-dialog-title" className="text-lg font-semibold text-gray-900">
              ¿Restaurar el diseño por defecto?
            </h3>
            <p className="mt-2 text-sm text-gray-600">
              La invitación regresará al diseño por defecto de la plantilla y se perderán los
              cambios que hayas hecho.
            </p>
          </div>
        </div>
        <div className="mt-5 flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Volver
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-600"
          >
            Restaurar y guardar
          </button>
        </div>
      </div>
    </div>
  );
}
