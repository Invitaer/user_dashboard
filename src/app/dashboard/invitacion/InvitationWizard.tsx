'use client';

import { useEffect, useState } from 'react';
import {
  PALETTES,
  applyPalette,
  buildStarterInvitation,
  sectionData,
  setContact,
  setSectionEnabled,
  setStyleAssets,
  updateSectionData,
} from '@/lib/invitationStarter';
import type { Event, Invitation } from '@/types';
import { sectionLabel } from './sectionMeta';

const STEPS = ['Contacto', 'Ceremonia y recepción', 'Secciones', 'Estilo', 'Revisar y publicar'] as const;

// Always shown: without them the invitation has no cover or way to confirm.
const LOCKED_SECTIONS = new Set(['hero', 'rsvp']);

const INPUT =
  'w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-rose-400';
const CARD = 'space-y-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-200';
const PRIMARY =
  'rounded-xl bg-rose-500 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-rose-600 disabled:opacity-60';
const SECONDARY =
  'rounded-xl border border-gray-300 bg-white px-5 py-2 text-sm font-semibold text-gray-700 shadow-sm hover:bg-gray-50 disabled:opacity-50';

// 10 to 15 digits once spaces, dashes and a leading + are removed.
function normalizePhone(value: string): string {
  return value.replace(/[\s\-+()]/g, '');
}

function Field({
  id,
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium text-gray-700">
        {label}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={INPUT}
      />
    </div>
  );
}

interface InvitationWizardProps {
  event: Event;
  publishing: boolean;
  publishError: string | null;
  onPublish: (draft: Invitation) => void;
  /** Called with every draft change so the preview can render it unpublished. */
  onDraftChange: (draft: Invitation) => void;
}

export default function InvitationWizard({
  event,
  publishing,
  publishError,
  onPublish,
  onDraftChange,
}: InvitationWizardProps) {
  const [draft, setDraft] = useState<Invitation | null>(() => buildStarterInvitation(event));
  const [started, setStarted] = useState(false);
  const [step, setStep] = useState(0);
  const [stepError, setStepError] = useState<string | null>(null);

  useEffect(() => {
    if (started && draft) onDraftChange(draft);
  }, [started, draft, onDraftChange]);

  const card = 'rounded-2xl bg-white p-6 text-sm text-gray-600 shadow-sm ring-1 ring-gray-200';

  if (!draft) {
    return (
      <p className={card}>
        Esta invitación aún no tiene contenido publicado, y este tipo de evento todavía no tiene un
        diseño disponible.
      </p>
    );
  }

  if (!started) {
    return (
      <div className={`${card} space-y-4`}>
        <p>Esta invitación aún no tiene contenido publicado.</p>
        <p>Te guiamos en {STEPS.length} pasos para crearla. Podrás afinar cada detalle después.</p>
        <button type="button" className={PRIMARY} onClick={() => setStarted(true)}>
          Crear mi invitación
        </button>
      </div>
    );
  }

  const update = (fn: (d: Invitation) => Invitation) => setDraft((d) => (d ? fn(d) : d));
  const ceremony = sectionData(draft, 'ceremony');
  const reception = sectionData(draft, 'reception');
  const paletteId = PALETTES.find(
    (p) => JSON.stringify(p.theme) === JSON.stringify(draft.theme),
  )?.id;

  const validateStep = (): string | null => {
    if (step === 0) {
      const digits = normalizePhone(draft.settings.whatsappNumber);
      if (!/^\d{10,15}$/.test(digits)) {
        return 'Escribe un número de WhatsApp de 10 a 15 dígitos para recibir las confirmaciones.';
      }
    }
    return null;
  };

  const next = () => {
    const error = validateStep();
    setStepError(error);
    if (!error) setStep((s) => Math.min(s + 1, STEPS.length - 1));
  };

  const back = () => {
    setStepError(null);
    setStep((s) => Math.max(s - 1, 0));
  };

  const publish = () =>
    onPublish(
      setContact(draft, {
        whatsappNumber: normalizePhone(draft.settings.whatsappNumber),
        mapsUrl: draft.settings.mapsUrl.trim(),
      }),
    );

  return (
    <div className="space-y-4">
      <ol className="flex flex-wrap gap-2" aria-label="Pasos para crear la invitación">
        {STEPS.map((label, i) => (
          <li
            key={label}
            aria-current={i === step ? 'step' : undefined}
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              i === step
                ? 'bg-rose-500 text-white'
                : i < step
                  ? 'bg-rose-100 text-rose-700'
                  : 'bg-gray-100 text-gray-500'
            }`}
          >
            {i + 1}. {label}
          </li>
        ))}
      </ol>

      <section className={CARD} aria-labelledby="wizard-step-title">
        <h2 id="wizard-step-title" className="text-lg font-semibold text-gray-900">
          {STEPS[step]}
        </h2>

        {step === 0 && (
          <>
            <Field
              id="wizard-whatsapp"
              label="WhatsApp para confirmaciones"
              type="tel"
              placeholder="5215512345678"
              value={draft.settings.whatsappNumber}
              onChange={(v) => update((d) => setContact(d, { whatsappNumber: v, mapsUrl: d.settings.mapsUrl }))}
            />
            <Field
              id="wizard-maps"
              label="Google Maps general (URL, opcional)"
              type="url"
              value={draft.settings.mapsUrl}
              onChange={(v) => update((d) => setContact(d, { whatsappNumber: d.settings.whatsappNumber, mapsUrl: v }))}
            />
          </>
        )}

        {step === 1 && (
          <div className="grid gap-6 md:grid-cols-2">
            <fieldset className="space-y-3">
              <legend className="mb-1 font-semibold text-gray-800">{sectionLabel('ceremony')}</legend>
              <Field id="wizard-ceremony-place" label="Lugar" value={ceremony.place ?? ''}
                onChange={(v) => update((d) => updateSectionData(d, 'ceremony', { place: v }))} />
              <Field id="wizard-ceremony-address" label="Dirección" value={ceremony.address ?? ''}
                onChange={(v) => update((d) => updateSectionData(d, 'ceremony', { address: v }))} />
              <Field id="wizard-ceremony-time" label="Hora" placeholder="5:00 PM" value={ceremony.time ?? ''}
                onChange={(v) => update((d) => updateSectionData(d, 'ceremony', { time: v }))} />
              <Field id="wizard-ceremony-maps" label="Google Maps (URL)" type="url" value={ceremony.mapsUrl ?? ''}
                onChange={(v) => update((d) => updateSectionData(d, 'ceremony', { mapsUrl: v }))} />
            </fieldset>
            <fieldset className="space-y-3">
              <legend className="mb-1 font-semibold text-gray-800">{sectionLabel('reception')}</legend>
              <Field id="wizard-reception-venue" label="Salón" value={reception.venue ?? ''}
                onChange={(v) => update((d) => updateSectionData(d, 'reception', { venue: v }))} />
              <Field id="wizard-reception-address" label="Dirección del salón" value={reception.address ?? ''}
                onChange={(v) => update((d) => updateSectionData(d, 'reception', { address: v }))} />
              <Field id="wizard-reception-time" label="Hora de la recepción" placeholder="7:00 PM" value={reception.time ?? ''}
                onChange={(v) => update((d) => updateSectionData(d, 'reception', { time: v }))} />
              <Field id="wizard-reception-maps" label="Google Maps del salón (URL)" type="url" value={reception.mapsUrl ?? ''}
                onChange={(v) => update((d) => updateSectionData(d, 'reception', { mapsUrl: v }))} />
            </fieldset>
          </div>
        )}

        {step === 2 && (
          <>
            <p className="text-sm text-gray-500">
              Elige qué secciones verán tus invitados. Podrás cambiarlo cuando quieras.
            </p>
            <ul className="grid gap-2 sm:grid-cols-2">
              {draft.sections.map((section) => {
                const locked = LOCKED_SECTIONS.has(section.type);
                return (
                  <li key={section.type}>
                    <label className="flex items-center gap-2 text-sm text-gray-700">
                      <input
                        type="checkbox"
                        checked={section.enabled}
                        disabled={locked}
                        onChange={(e) => update((d) => setSectionEnabled(d, section.type, e.target.checked))}
                      />
                      {sectionLabel(section.type)}
                      {locked && <span className="text-xs text-gray-400">(siempre visible)</span>}
                    </label>
                  </li>
                );
              })}
            </ul>
          </>
        )}

        {step === 3 && (
          <>
            <fieldset>
              <legend className="mb-2 text-sm font-medium text-gray-700">Colores</legend>
              <div className="flex flex-wrap gap-2">
                {PALETTES.map((p) => (
                  <label
                    key={p.id}
                    className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-sm ${
                      paletteId === p.id ? 'border-rose-400 ring-2 ring-rose-200' : 'border-gray-200'
                    }`}
                  >
                    <input
                      type="radio"
                      name="wizard-palette"
                      className="sr-only"
                      checked={paletteId === p.id}
                      onChange={() => update((d) => applyPalette(d, p.id))}
                    />
                    <span aria-hidden className="h-4 w-4 rounded-full" style={{ background: p.theme.accent }} />
                    {p.label}
                  </label>
                ))}
              </div>
            </fieldset>
            <Field
              id="wizard-hero-image"
              label="Imagen de portada (URL)"
              type="url"
              value={draft.assets.heroImage ?? ''}
              onChange={(v) => update((d) => setStyleAssets(d, { heroImage: v, music: d.assets.music ?? '' }))}
            />
            <Field
              id="wizard-music"
              label="Música (URL, opcional)"
              type="url"
              value={draft.assets.music ?? ''}
              onChange={(v) => update((d) => setStyleAssets(d, { heroImage: d.assets.heroImage ?? '', music: v }))}
            />
          </>
        )}

        {step === 4 && (
          <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[auto_1fr]">
            <dt className="font-medium text-gray-500">WhatsApp</dt>
            <dd className="text-gray-900">{normalizePhone(draft.settings.whatsappNumber)}</dd>
            <dt className="font-medium text-gray-500">{sectionLabel('ceremony')}</dt>
            <dd className="text-gray-900">{[ceremony.place, ceremony.time].filter(Boolean).join(' · ') || 'Sin datos'}</dd>
            <dt className="font-medium text-gray-500">{sectionLabel('reception')}</dt>
            <dd className="text-gray-900">{[reception.venue, reception.time].filter(Boolean).join(' · ') || 'Sin datos'}</dd>
            <dt className="font-medium text-gray-500">Secciones visibles</dt>
            <dd className="text-gray-900">{draft.sections.filter((s) => s.enabled).length} de {draft.sections.length}</dd>
            <dt className="font-medium text-gray-500">Colores</dt>
            <dd className="text-gray-900">{PALETTES.find((p) => p.id === paletteId)?.label ?? 'Personalizados'}</dd>
          </dl>
        )}

        {stepError && (
          <p role="alert" className="text-sm text-red-600">
            {stepError}
          </p>
        )}
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className={SECONDARY} onClick={back} disabled={step === 0 || publishing}>
          Anterior
        </button>
        {step < STEPS.length - 1 ? (
          <button type="button" className={PRIMARY} onClick={next}>
            Siguiente
          </button>
        ) : (
          <button type="button" className={PRIMARY} onClick={publish} disabled={publishing}>
            {publishing ? 'Publicando…' : 'Publicar invitación'}
          </button>
        )}
        {publishError && (
          <p role="alert" className="text-sm text-red-600">
            {publishError}
          </p>
        )}
      </div>
    </div>
  );
}
