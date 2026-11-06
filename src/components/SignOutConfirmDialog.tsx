'use client';

interface Props {
  onConfirm: () => void;
  onCancel: () => void;
}

export default function SignOutConfirmDialog({ onConfirm, onCancel }: Props) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="sign-out-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
    >
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl ring-1 ring-gray-200">
        <h3 id="sign-out-dialog-title" className="text-lg font-semibold text-gray-900">
          Cerrar sesión
        </h3>
        <p className="mt-2 text-sm text-gray-600">¿Seguro que quieres cerrar sesión?</p>
        <div className="mt-5 flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
          >
            Cerrar sesión
          </button>
        </div>
      </div>
    </div>
  );
}
