'use client';

import { useId, useState } from 'react';
import { isEventDerived } from './sectionMeta';

interface Props {
  sectionType: string;
  data: Record<string, unknown>;
  onChange: (data: Record<string, unknown>) => void;
}

const inputClass =
  'w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-rose-400 focus:outline-none focus:ring-1 focus:ring-rose-400 read-only:bg-gray-100 read-only:text-gray-500';

/**
 * Generic editor for a section's `data`. Sections differ per design, so the
 * fields come from the stored content itself: scalars get a typed input,
 * lists and nested objects are edited as JSON.
 */
export default function SectionDataFields({ sectionType, data, onChange }: Props) {
  const entries = Object.entries(data);
  if (entries.length === 0) {
    return <p className="text-sm text-gray-500">Esta sección no tiene contenido editable.</p>;
  }

  const setField = (key: string, value: unknown) => onChange({ ...data, [key]: value });

  return (
    <div className="space-y-3">
      {entries.map(([key, value]) => (
        <Field
          key={key}
          name={key}
          value={value}
          readOnly={isEventDerived(sectionType, key)}
          onChange={(next) => setField(key, next)}
        />
      ))}
    </div>
  );
}

interface FieldProps {
  name: string;
  value: unknown;
  readOnly: boolean;
  onChange: (value: unknown) => void;
}

function Field({ name, value, readOnly, onChange }: FieldProps) {
  const id = useId();
  const hint = readOnly ? (
    <p className="mt-1 text-xs text-gray-400">Se toma de los datos del evento.</p>
  ) : null;

  if (typeof value === 'boolean') {
    return (
      <label htmlFor={id} className="flex items-center gap-2 text-sm text-gray-700">
        <input
          id={id}
          type="checkbox"
          checked={value}
          disabled={readOnly}
          onChange={(e) => onChange(e.target.checked)}
        />
        {name}
      </label>
    );
  }

  const label = (
    <label htmlFor={id} className="mb-1 block text-xs font-medium text-gray-600">
      {name}
    </label>
  );

  if (typeof value === 'number') {
    return (
      <div>
        {label}
        <input
          id={id}
          type="number"
          className={inputClass}
          value={value}
          readOnly={readOnly}
          onChange={(e) => onChange(e.target.valueAsNumber)}
        />
        {hint}
      </div>
    );
  }

  if (typeof value === 'string') {
    const long = value.length > 80 || value.includes('\n');
    return (
      <div>
        {label}
        {long ? (
          <textarea
            id={id}
            rows={3}
            className={inputClass}
            value={value}
            readOnly={readOnly}
            onChange={(e) => onChange(e.target.value)}
          />
        ) : (
          <input
            id={id}
            type="text"
            className={inputClass}
            value={value}
            readOnly={readOnly}
            onChange={(e) => onChange(e.target.value)}
          />
        )}
        {hint}
      </div>
    );
  }

  return (
    <div>
      {label}
      <JsonField id={id} value={value} readOnly={readOnly} onChange={onChange} />
      {hint}
    </div>
  );
}

function JsonField({
  id,
  value,
  readOnly,
  onChange,
}: {
  id: string;
  value: unknown;
  readOnly: boolean;
  onChange: (value: unknown) => void;
}) {
  const [text, setText] = useState(() => JSON.stringify(value, null, 2));
  const [invalid, setInvalid] = useState(false);

  return (
    <>
      <textarea
        id={id}
        rows={Math.min(12, text.split('\n').length + 1)}
        className={`${inputClass} font-mono text-xs`}
        value={text}
        readOnly={readOnly}
        onChange={(e) => {
          setText(e.target.value);
          try {
            onChange(JSON.parse(e.target.value));
            setInvalid(false);
          } catch {
            setInvalid(true);
          }
        }}
      />
      {invalid && (
        <p className="mt-1 text-xs text-red-600">
          JSON inválido: este campo no se guardará hasta corregirlo.
        </p>
      )}
    </>
  );
}
