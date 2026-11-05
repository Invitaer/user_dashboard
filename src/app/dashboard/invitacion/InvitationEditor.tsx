'use client';

import { useState } from 'react';
import type { Invitation, InvitationSection } from '@/types';
import SectionDataFields from './SectionDataFields';
import { sectionLabel } from './sectionMeta';

interface Props {
  invitation: Invitation;
  saving: boolean;
  saveError: string | null;
  saved: boolean;
  onSave: (invitation: Invitation) => void;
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

export default function InvitationEditor({ invitation, saving, saveError, saved, onSave }: Props) {
  const [draft, setDraft] = useState<Invitation>(() => ({
    ...invitation,
    sections: renumber([...invitation.sections].sort((a, b) => a.order - b.order)),
  }));
  const [expanded, setExpanded] = useState<string | null>(null);

  const updateSection = (index: number, patch: Partial<InvitationSection>) =>
    setDraft((d) => ({
      ...d,
      sections: d.sections.map((s, i) => (i === index ? { ...s, ...patch } : s)),
    }));

  const moveSection = (index: number, delta: -1 | 1) =>
    setDraft((d) => {
      const target = index + delta;
      if (target < 0 || target >= d.sections.length) return d;
      const sections = [...d.sections];
      [sections[index], sections[target]] = [sections[target], sections[index]];
      return { ...d, sections: renumber(sections) };
    });

  return (
    <form
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        onSave(draft);
      }}
    >
      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-200">
        <h2 className="mb-3 text-sm font-semibold text-gray-900">Secciones</h2>
        <ul className="divide-y divide-gray-100">
          {draft.sections.map((section, index) => {
            const label = sectionLabel(section.type);
            const key = `${section.type}-${index}`;
            const isOpen = expanded === key;
            return (
              <li key={key} className="py-2">
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    aria-label={`Mostrar sección ${label}`}
                    checked={section.enabled}
                    onChange={(e) => updateSection(index, { enabled: e.target.checked })}
                    className="h-4 w-4 accent-rose-500"
                  />
                  <span
                    className={`flex-1 text-sm ${section.enabled ? 'text-gray-900' : 'text-gray-400 line-through'}`}
                  >
                    {label}
                  </span>
                  <button
                    type="button"
                    aria-label={`Subir ${label}`}
                    disabled={index === 0}
                    onClick={() => moveSection(index, -1)}
                    className="rounded px-2 text-gray-500 hover:bg-gray-100 disabled:opacity-30"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    aria-label={`Bajar ${label}`}
                    disabled={index === draft.sections.length - 1}
                    onClick={() => moveSection(index, 1)}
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
            );
          })}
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

      <div className="sticky bottom-0 flex items-center gap-3 bg-gradient-to-t from-gray-50 py-3">
        <button
          type="submit"
          disabled={saving}
          className="rounded-xl bg-rose-500 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-rose-600 disabled:opacity-60"
        >
          {saving ? 'Guardando…' : 'Guardar cambios'}
        </button>
        {saved && !saveError && <span className="text-sm text-green-600">Cambios guardados.</span>}
        {saveError && (
          <p role="alert" className="text-sm text-red-600">
            {saveError}
          </p>
        )}
      </div>
    </form>
  );
}
