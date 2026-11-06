'use client';

import { useEffect, useId, useRef, useState } from 'react';

interface EventOption {
  id: string;
  name: string;
  slug: string;
}

interface Props {
  events: EventOption[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

/**
 * A select whose options show title and slug on two lines, which a native
 * <select> cannot render; closed, it shows only the selected slug.
 */
export default function EventSwitcher({ events, selectedId, onSelect }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const labelId = useId();
  const listId = useId();

  const selected = events.find((e) => e.id === selectedId) ?? null;

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setIsOpen(false);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div ref={rootRef} className="relative">
      <span
        id={labelId}
        className="mb-2 block px-3 text-xs font-semibold uppercase tracking-wide text-gray-400"
      >
        Mis Eventos
      </span>
      <button
        type="button"
        aria-labelledby={labelId}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={isOpen ? listId : undefined}
        onClick={() => setIsOpen((open) => !open)}
        className="flex w-full items-center justify-between gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2 text-left focus:border-rose-500 focus:outline-none focus:ring-1 focus:ring-rose-500"
      >
        <span className="truncate font-mono text-xs text-gray-900">{selected?.slug}</span>
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className={['h-4 w-4 shrink-0 text-gray-400 transition-transform', isOpen ? 'rotate-180' : ''].join(' ')}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
          aria-hidden
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && (
        <ul
          id={listId}
          role="listbox"
          aria-labelledby={labelId}
          className="absolute inset-x-0 z-50 mt-1 flex max-h-72 flex-col gap-1 overflow-y-auto rounded-lg border border-gray-200 bg-white p-1 shadow-lg"
        >
          {events.map((e) => {
            const isSelected = e.id === selected?.id;
            const choose = () => {
              onSelect(e.id);
              setIsOpen(false);
            };

            return (
              <li
                key={e.id}
                role="option"
                aria-selected={isSelected}
                tabIndex={0}
                onClick={choose}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    choose();
                  }
                }}
                className={[
                  'cursor-pointer rounded-lg px-3 py-2 transition-colors',
                  isSelected
                    ? 'bg-rose-600 text-white'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900',
                ].join(' ')}
              >
                <span className="block truncate text-sm font-medium">{e.name}</span>
                <span
                  className={[
                    'block truncate font-mono text-xs',
                    isSelected ? 'text-rose-100' : 'text-gray-400',
                  ].join(' ')}
                >
                  {e.slug}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
