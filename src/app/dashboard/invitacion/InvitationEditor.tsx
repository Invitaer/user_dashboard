'use client';

import { Fragment, useEffect, useMemo, useState } from 'react';
import { previewSectionAnchor } from '@/lib/invitation';
import type { Invitation, InvitationSection } from '@/types';
import ResetConfirmDialog from './ResetConfirmDialog';
import SectionDataFields from './SectionDataFields';
import { sectionLabel } from './sectionMeta';

interface Props {
  invitation: Invitation;
  saving: boolean;
  saveError: string | null;
  saved: boolean;
  onSave: (invitation: Invitation) => void;
  /** The invitation as first stored for the event; null while loading or when it has none. */
  original: Invitation | null;
  /** Scrolls the preview to the section rendered under `anchor`. */
  onViewSection: (anchor: string) => void;
  /** Receives every draft, the initial saved one included, for the live preview. */
  onDraftChange: (draft: Invitation) => void;
}

const inputClass =
  'w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-rose-400 focus:outline-none focus:ring-1 focus:ring-rose-400';

const THEME_FIELDS: { key: keyof Invitation['theme']; label: string }[] = [
  { key: 'bgBase', label: 'Fondo' },
  { key: 'bgCard', label: 'Tarjetas' },
  { key: 'accent', label: 'Acento' },
  { key: 'text', label: 'Texto' },
];

/** `order` always mirrors the list position, so the saved order is what the user sees. */
function renumber(sections: InvitationSection[]): InvitationSection[] {
  return sections.map((section, index) => ({ ...section, order: index + 1 }));
}

/** JSON with sorted keys: the stored original and the saved copy may serialize keys in any order. */
function canonical(value: unknown): string {
  return JSON.stringify(value, (_key, v) =>
    v && typeof v === 'object' && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b)))
      : v,
  );
}

function sameContent(a: Invitation, b: Invitation): boolean {
  return canonical(a) === canonical(b);
}

function toDraft(invitation: Invitation): Invitation {
  return {
    ...invitation,
    sections: renumber([...invitation.sections].sort((a, b) => a.order - b.order)),
  };
}

export default function InvitationEditor({
  invitation,
  saving,
  saveError,
  saved,
  onSave,
  original,
  onViewSection,
  onDraftChange,
}: Props) {
  const savedDraft = useMemo(() => toDraft(invitation), [invitation]);
  const [draft, setDraft] = useState<Invitation>(savedDraft);
  useEffect(() => onDraftChange(draft), [draft, onDraftChange]);
  const [expanded, setExpanded] = useState<string | null>(null);
  const isDirty = JSON.stringify(draft) !== JSON.stringify(savedDraft);

  const originalDraft = useMemo(() => (original ? toDraft(original) : null), [original]);
  const isAtOriginal = originalDraft !== null && sameContent(draft, originalDraft);

  const cancelChanges = () => {
    setDraft(savedDraft);
    setExpanded(null);
    setIsResetDraft(false);
  };

  // A draft that came from "Reiniciar" overwrites the customized invitation,
  // so saving it asks for confirmation first.
  const [isResetDraft, setIsResetDraft] = useState(false);
  const [confirmingReset, setConfirmingReset] = useState(false);

  // Only replaces the draft: nothing is stored until "Guardar cambios", and
  // "Cancelar" still returns to the saved invitation.
  const resetToOriginal = () => {
    if (!originalDraft) return;
    setDraft(originalDraft);
    setExpanded(null);
    setIsResetDraft(true);
  };

  const updateSection = (index: number, patch: Partial<InvitationSection>) =>
    setDraft((d) => ({
      ...d,
      sections: d.sections.map((s, i) => (i === index ? { ...s, ...patch } : s)),
    }));

  const moveSectionTo = (from: number, to: number) =>
    setDraft((d) => {
      if (from === to || to < 0 || to >= d.sections.length) return d;
      const sections = [...d.sections];
      const [moved] = sections.splice(from, 1);
      sections.splice(to, 0, moved);
      return { ...d, sections: renumber(sections) };
    });

  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);
  const endDrag = () => {
    setDragIndex(null);
    setOverIndex(null);
  };
  const dropDragged = () => {
    if (dragIndex !== null && overIndex !== null) moveSectionTo(dragIndex, overIndex);
    endDrag();
  };

  // The dragged row takes the hovered row's place: the slot opens above it when
  // moving up and below it when moving down.
  const slotIndex =
    dragIndex === null || overIndex === null || overIndex === dragIndex
      ? null
      : overIndex < dragIndex
        ? overIndex
        : overIndex + 1;

  const dropSlot = (
    <li
      aria-hidden
      data-testid="drop-slot"
      onDragOver={(e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
      }}
      onDrop={(e) => {
        e.preventDefault();
        dropDragged();
      }}
      className="animate-drop-slot overflow-hidden py-1"
    >
      <div className="h-full animate-pulse rounded-lg border-2 border-dashed border-rose-300 bg-rose-50" />
    </li>
  );

  // Stable per section rather than per position, so an open editor follows
  // its section when the list is reordered.
  const sectionOccurrences = draft.sections.map(
    (section, index) => draft.sections.slice(0, index).filter((s) => s.type === section.type).length,
  );
  const sectionKeys = draft.sections.map(
    (section, index) => `${section.type}-${sectionOccurrences[index]}`,
  );

  return (
    <form
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        if (isResetDraft) setConfirmingReset(true);
        else onSave(draft);
      }}
    >
      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-200">
        <h2 className="text-sm font-semibold text-gray-900">Secciones</h2>
        <p className="mb-3 text-xs text-gray-500">
          Arrastra una sección o usa las flechas para cambiar su orden.
        </p>
        <ul className="divide-y divide-gray-100">
          {draft.sections.map((section, index) => {
            const label = sectionLabel(section.type);
            const key = sectionKeys[index];
            const isOpen = expanded === key;
            return (
              <Fragment key={key}>
                {slotIndex === index && dropSlot}
                <li
                  onDragOver={(e) => {
                    if (dragIndex === null) return;
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                    setOverIndex(index);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    dropDragged();
                  }}
                  className={['py-2 transition-opacity', dragIndex === index ? 'opacity-40' : ''].join(' ')}
                >
                  <div
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.effectAllowed = 'move';
                      // Firefox starts no drag without data.
                      e.dataTransfer.setData('text/plain', section.type);
                      setDragIndex(index);
                    }}
                    onDragEnd={endDrag}
                    className="flex cursor-grab items-center gap-3 rounded-lg active:cursor-grabbing"
                  >
                    <span aria-hidden className="px-1 text-gray-400">
                      ⠿
                    </span>
                    <input
                      type="checkbox"
                      aria-label={`Mostrar sección ${label}`}
                      checked={section.enabled}
                      onChange={(e) => updateSection(index, { enabled: e.target.checked })}
                      className="h-4 w-4 accent-rose-500"
                    />
                    <div className="flex flex-1 items-baseline gap-2">
                      <span
                        className={`text-sm ${section.enabled ? 'text-gray-900' : 'text-gray-400 line-through'}`}
                      >
                        {label}
                      </span>
                      <button
                        type="button"
                        aria-label={`Ver ${label} en la vista previa`}
                        title={section.enabled ? undefined : 'Sección oculta en la vista previa'}
                        disabled={!section.enabled}
                        onClick={() => onViewSection(previewSectionAnchor(section.type, sectionOccurrences[index]))}
                        className="text-xs text-rose-600 underline-offset-2 hover:underline disabled:cursor-not-allowed disabled:text-gray-300 disabled:no-underline"
                      >
                        Ver
                      </button>
                    </div>
                    <button
                      type="button"
                      aria-label={`Subir ${label}`}
                      disabled={index === 0}
                      onClick={() => moveSectionTo(index, index - 1)}
                      className="rounded px-2 text-gray-500 hover:bg-gray-100 disabled:opacity-30"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      aria-label={`Bajar ${label}`}
                      disabled={index === draft.sections.length - 1}
                      onClick={() => moveSectionTo(index, index + 1)}
                      className="rounded px-2 text-gray-500 hover:bg-gray-100 disabled:opacity-30"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      aria-label={`Editar contenido de ${label}`}
                      aria-expanded={isOpen}
                      onClick={() => setExpanded(isOpen ? null : key)}
                      className="rounded-lg px-2 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50"
                    >
                      {isOpen ? 'Cerrar' : 'Editar'}
                    </button>
                  </div>
                  {isOpen && (
                    <div className="mt-3 rounded-xl bg-gray-50 p-4">
                      <SectionDataFields
                        sectionType={section.type}
                        data={section.data}
                        onChange={(data) => updateSection(index, { data })}
                      />
                    </div>
                  )}
                </li>
              </Fragment>
            );
          })}
          {slotIndex === draft.sections.length && dropSlot}
        </ul>
      </section>

      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-200">
        <h2 className="mb-3 text-sm font-semibold text-gray-900">Colores</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {THEME_FIELDS.map(({ key, label }) => (
            <label key={key} className="text-xs font-medium text-gray-600">
              {label}
              <input
                type="color"
                value={draft.theme[key]}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, theme: { ...d.theme, [key]: e.target.value } }))
                }
                className="mt-1 block h-9 w-full cursor-pointer rounded border border-gray-300"
              />
            </label>
          ))}
        </div>
      </section>

      <section className="space-y-3 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-200">
        <h2 className="text-sm font-semibold text-gray-900">General</h2>
        <label className="block text-xs font-medium text-gray-600">
          Imagen de portada (URL)
          <input
            type="url"
            className={`${inputClass} mt-1`}
            value={draft.assets.heroImage ?? ''}
            onChange={(e) =>
              setDraft((d) => ({ ...d, assets: { ...d.assets, heroImage: e.target.value || null } }))
            }
          />
        </label>
        <label className="block text-xs font-medium text-gray-600">
          Música (URL)
          <input
            type="url"
            className={`${inputClass} mt-1`}
            value={draft.assets.music ?? ''}
            onChange={(e) =>
              setDraft((d) => ({ ...d, assets: { ...d.assets, music: e.target.value || null } }))
            }
          />
        </label>
        <label className="block text-xs font-medium text-gray-600">
          WhatsApp de contacto
          <input
            type="text"
            className={`${inputClass} mt-1`}
            value={draft.settings.whatsappNumber}
            onChange={(e) =>
              setDraft((d) => ({ ...d, settings: { ...d.settings, whatsappNumber: e.target.value } }))
            }
          />
        </label>
        <label className="block text-xs font-medium text-gray-600">
          Google Maps (URL)
          <input
            type="url"
            className={`${inputClass} mt-1`}
            value={draft.settings.mapsUrl}
            onChange={(e) =>
              setDraft((d) => ({ ...d, settings: { ...d.settings, mapsUrl: e.target.value } }))
            }
          />
        </label>
        <label className="flex items-center gap-2 text-sm text-gray-700">
          <input
            type="checkbox"
            checked={draft.settings.musicAutoplay}
            onChange={(e) =>
              setDraft((d) => ({ ...d, settings: { ...d.settings, musicAutoplay: e.target.checked } }))
            }
          />
          Reproducir música automáticamente
        </label>
      </section>

      <div className="sticky bottom-0 z-10 flex flex-wrap items-center gap-3 rounded-2xl bg-white px-5 py-3 shadow-[0_-4px_16px_rgba(0,0,0,0.08)] ring-1 ring-gray-200">
        <button
          type="submit"
          disabled={saving}
          className="rounded-xl bg-rose-500 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-rose-600 disabled:opacity-60"
        >
          {saving ? 'Guardando…' : 'Guardar cambios'}
        </button>
        <button
          type="button"
          onClick={cancelChanges}
          disabled={(!isDirty && !isResetDraft) || saving}
          title="Deshace los cambios sin guardar"
          className="rounded-xl border border-gray-300 bg-white px-5 py-2 text-sm font-semibold text-gray-700 shadow-sm hover:bg-gray-50 disabled:opacity-50"
        >
          Cancelar
        </button>
        <button
          type="button"
          onClick={resetToOriginal}
          disabled={!originalDraft || isAtOriginal || saving}
          title={
            !originalDraft
              ? 'Esta invitación no tiene una versión original guardada'
              : isAtOriginal
                ? 'La invitación ya tiene su diseño por defecto'
                : 'Regresa la invitación a su versión original'
          }
          className="rounded-xl px-4 py-2 text-sm font-semibold text-gray-500 hover:bg-gray-100 hover:text-gray-800 disabled:opacity-50 disabled:hover:bg-transparent disabled:hover:text-gray-500"
        >
          Reiniciar
        </button>
        {confirmingReset && (
          <ResetConfirmDialog
            onConfirm={() => {
              setConfirmingReset(false);
              onSave(draft);
            }}
            onCancel={() => setConfirmingReset(false)}
          />
        )}
        {saved && !saveError && (
          <span role="status" className="text-sm font-semibold text-[#28A755]">
            Cambios guardados.
          </span>
        )}
        {saveError && (
          <p role="alert" className="text-sm text-red-600">
            {saveError}
          </p>
        )}
      </div>
    </form>
  );
}
