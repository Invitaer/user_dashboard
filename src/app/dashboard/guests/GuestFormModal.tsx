'use client';

import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { RsvpStatus } from '@/types';
import type { Guest } from '@/types';

const schema = z.object({
  name: z.string().min(1, 'El nombre es requerido'),
  phone: z.string().min(1, 'El teléfono es requerido'),
  email: z.string().email('Correo inválido').or(z.literal('')).optional(),
  rsvpStatus: z.nativeEnum(RsvpStatus).optional(),
});

export type GuestFormValues = z.infer<typeof schema>;

interface GuestFormModalProps {
  open: boolean;
  onClose: () => Promise<void> | void;
  onSubmit: (values: GuestFormValues) => Promise<void>;
  guest?: Guest | null;
  loading?: boolean;
}

export default function GuestFormModal({
  open,
  onClose,
  onSubmit,
  guest,
  loading = false,
}: GuestFormModalProps) {
  const isEdit = !!guest;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<GuestFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      phone: '',
      email: '',
      rsvpStatus: RsvpStatus.PENDING,
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        name: guest?.name ?? '',
        phone: guest?.phone ?? '',
        email: guest?.email ?? '',
        rsvpStatus: guest?.rsvpStatus ?? RsvpStatus.PENDING,
      });
    }
  }, [open, guest, reset]);

  const handleClose = async () => {
    reset();
    await onClose();
  };

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="guest-form-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
    >
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl ring-1 ring-gray-200">
        <h3 id="guest-form-title" className="mb-4 text-lg font-semibold text-gray-900">
          {isEdit ? 'Editar invitado' : 'Nuevo invitado'}
        </h3>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          {/* Name */}
          <div>
            <label htmlFor="guest-name" className="block text-sm font-medium text-gray-700">
              Nombre completo
            </label>
            <input
              id="guest-name"
              type="text"
              placeholder="Ej. María García López"
              aria-label="Nombre"
              {...register('name')}
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-rose-500"
            />
            {errors.name && (
              <p role="alert" className="mt-1 text-xs text-red-600">
                {errors.name.message}
              </p>
            )}
          </div>

          {/* Phone */}
          <div>
            <label htmlFor="guest-phone" className="block text-sm font-medium text-gray-700">
              Teléfono
            </label>
            <input
              id="guest-phone"
              type="tel"
              placeholder="Ej. +52 55 1234 5678"
              aria-label="Teléfono"
              {...register('phone')}
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-rose-500"
            />
            {errors.phone && (
              <p role="alert" className="mt-1 text-xs text-red-600">
                {errors.phone.message}
              </p>
            )}
          </div>

          {/* Email */}
          <div>
            <label htmlFor="guest-email" className="block text-sm font-medium text-gray-700">
              Correo electrónico (opcional)
            </label>
            <input
              id="guest-email"
              type="email"
              placeholder="correo@ejemplo.com"
              aria-label="Email"
              {...register('email')}
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-rose-500"
            />
            {errors.email && (
              <p role="alert" className="mt-1 text-xs text-red-600">
                {errors.email.message}
              </p>
            )}
          </div>

          {/* RsvpStatus */}
          <div>
            <label htmlFor="guest-rsvp" className="block text-sm font-medium text-gray-700">
              Estado RSVP
            </label>
            <select
              id="guest-rsvp"
              aria-label="Estado RSVP"
              {...register('rsvpStatus')}
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-rose-500"
            >
              <option value={RsvpStatus.PENDING}>Pendiente</option>
              <option value={RsvpStatus.ACCEPTED}>Confirmada</option>
              <option value={RsvpStatus.DECLINED}>No asistirá</option>
            </select>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={handleClose}
              disabled={loading}
              className="flex-1 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
            >
              {loading ? 'Guardando...' : isEdit ? 'Guardar cambios' : 'Crear invitado'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
