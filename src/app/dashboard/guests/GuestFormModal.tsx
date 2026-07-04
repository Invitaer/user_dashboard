'use client';

import { useEffect } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { RsvpStatus } from '@/types';
import type { Guest } from '@/types';

// Input schema (what react-hook-form manages — string values from HTML inputs)
const formSchema = z.object({
  name: z.string().min(1, 'El nombre es requerido'),
  phone: z.string().min(1, 'El teléfono es requerido'),
  additionalPhones: z.array(z.object({ value: z.string() })),
  email: z.string().email('Correo inválido').or(z.literal('')).optional(),
  rsvpStatus: z.nativeEnum(RsvpStatus).optional(),
  tickets: z.string(),
  tableNumber: z.string().optional(),
});

// Validation + output schema (parses & coerces the form data)
const validationSchema = formSchema.extend({
  tickets: z.coerce.number().int().min(1, 'Mínimo 1 boleto'),
  tableNumber: z
    .string()
    .optional()
    .transform((v) => (v === '' || v === undefined ? undefined : parseInt(v, 10)))
    .pipe(z.number().int().min(1, 'Mesa debe ser mayor a 0').optional()),
});

// The form state type uses the raw form schema (strings from inputs)
type GuestFormInput = z.infer<typeof formSchema>;

// The output type after Zod transformation
type GuestFormOutput = z.infer<typeof validationSchema>;

// Public contract: what onSubmit receives (additionalPhones as string[])
export type GuestFormValues = Omit<GuestFormOutput, 'additionalPhones'> & {
  additionalPhones: string[];
};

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

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const resolver = zodResolver(validationSchema) as any;

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors },
  } = useForm<GuestFormInput>({
    resolver,
    defaultValues: {
      name: '',
      phone: '',
      additionalPhones: [],
      email: '',
      rsvpStatus: RsvpStatus.PENDING,
      tickets: '1',
      tableNumber: '',
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'additionalPhones',
  });

  useEffect(() => {
    if (open) {
      // reset() with additionalPhones repopulates the field array — no separate replace() needed
      reset({
        name: guest?.name ?? '',
        phone: guest?.phone ?? '',
        additionalPhones: (guest?.additionalPhones ?? []).map((v) => ({ value: v })),
        email: guest?.email ?? '',
        rsvpStatus: guest?.rsvpStatus ?? RsvpStatus.PENDING,
        tickets: String(guest?.tickets ?? 1),
        tableNumber: guest?.tableNumber != null ? String(guest.tableNumber) : '',
      });
    }
  }, [open, guest, reset]);

  const handleClose = async () => {
    reset();
    await onClose();
  };

  const handleFormSubmit = (raw: GuestFormInput) => {
    // zodResolver already coerced & validated — raw is actually GuestFormOutput at runtime
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const coerced = raw as any as GuestFormOutput;
    const mapped: GuestFormValues = {
      ...coerced,
      additionalPhones: coerced.additionalPhones
        .map((item) => item.value.trim())
        .filter((v) => v.length > 0),
    };
    return onSubmit(mapped);
  };

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="guest-form-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
    >
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl ring-1 ring-gray-200 max-h-[90vh] overflow-y-auto">
        <h3 id="guest-form-title" className="mb-4 text-lg font-semibold text-gray-900">
          {isEdit ? 'Editar invitado' : 'Nuevo invitado'}
        </h3>

        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4" noValidate>
          {/* Name */}
          <div>
            <label htmlFor="guest-name" className="block text-sm font-medium text-gray-700">
              Nombre(s)
            </label>
            <input
              id="guest-name"
              type="text"
              placeholder="Ej. Fam. González / María y Juan"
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

          {/* Phones section */}
          <fieldset>
            <legend className="block text-sm font-medium text-gray-700 mb-1">Teléfonos</legend>

            {/* Primary phone */}
            <div>
              <label htmlFor="guest-phone" className="block text-xs text-gray-500 mb-1">
                Teléfono principal
              </label>
              <input
                id="guest-phone"
                type="tel"
                placeholder="Ej. +52 55 1234 5678"
                aria-label="Teléfono principal"
                {...register('phone')}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-rose-500"
              />
              {errors.phone && (
                <p role="alert" className="mt-1 text-xs text-red-600">
                  {errors.phone.message}
                </p>
              )}
            </div>

            {/* Additional phones */}
            {fields.length > 0 && (
              <div className="mt-2 space-y-2">
                {fields.map((field, index) => (
                  <div key={field.id} className="flex items-center gap-2">
                    <label
                      htmlFor={`additional-phone-${index}`}
                      className="sr-only"
                    >
                      Teléfono adicional {index + 1}
                    </label>
                    <input
                      id={`additional-phone-${index}`}
                      type="tel"
                      placeholder={`Teléfono adicional ${index + 1}`}
                      aria-label={`Teléfono adicional ${index + 1}`}
                      {...register(`additionalPhones.${index}.value`)}
                      className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-rose-500"
                    />
                    <button
                      type="button"
                      onClick={() => remove(index)}
                      aria-label={`Quitar teléfono adicional ${index + 1}`}
                      className="rounded-lg border border-gray-300 px-2 py-2 text-xs text-gray-600 hover:bg-gray-50"
                    >
                      Quitar
                    </button>
                  </div>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => append({ value: '' })}
              className="mt-2 text-xs text-rose-600 hover:text-rose-700 font-medium"
            >
              + Agregar teléfono
            </button>
          </fieldset>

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

          {/* Tickets */}
          <div>
            <label htmlFor="guest-tickets" className="block text-sm font-medium text-gray-700">
              Boletos
            </label>
            <input
              id="guest-tickets"
              type="number"
              min={1}
              aria-label="Boletos"
              {...register('tickets')}
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-rose-500"
            />
            {errors.tickets && (
              <p role="alert" className="mt-1 text-xs text-red-600">
                {errors.tickets.message}
              </p>
            )}
          </div>

          {/* Table number */}
          <div>
            <label htmlFor="guest-table-number" className="block text-sm font-medium text-gray-700">
              Mesa (opcional)
            </label>
            <input
              id="guest-table-number"
              type="number"
              min={1}
              placeholder="Ej. 5"
              aria-label="Mesa (opcional)"
              {...register('tableNumber')}
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-rose-500"
            />
            {errors.tableNumber && (
              <p role="alert" className="mt-1 text-xs text-red-600">
                {errors.tableNumber.message}
              </p>
            )}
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
