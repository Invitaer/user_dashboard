'use client';

import { useId } from 'react';
import {
  HOTEL_STARS,
  SOCIAL_PLATFORMS,
  fieldLabel,
  isEventDerived,
  itemLabel,
  newListItem,
} from './sectionMeta';

interface Props {
  sectionType: string;
  data: Record<string, unknown>;
  onChange: (data: Record<string, unknown>) => void;
}

const inputClass =
  'w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:border-rose-400 focus:outline-none focus:ring-1 focus:ring-rose-400 read-only:bg-gray-100 read-only:text-gray-500 disabled:bg-gray-100 disabled:text-gray-500';

const labelClass = 'mb-1 block text-xs font-medium text-gray-600';

const groupClass = 'space-y-3 rounded-xl border border-gray-200 bg-white p-3';

const legendClass = 'px-1 text-xs font-semibold text-gray-700';

/**
 * Generic editor for a section's `data`. Sections differ per design, so the
 * fields come from the stored content itself and each value gets the control
 * that matches its shape: nested objects become groups, lists become
 * repeatable items.
 */
export default function SectionDataFields({ sectionType, data, onChange }: Props) {
  const entries = Object.entries(data);
  if (entries.length === 0) {
    return <p className="text-sm text-gray-500">Esta sección no tiene contenido editable.</p>;
  }

  return (
    <div className="space-y-3">
      {entries.map(([key, value]) => (
        <Field
          key={key}
          fieldKey={key}
          label={fieldLabel(key)}
          value={value}
          readOnly={isEventDerived(sectionType, key)}
          onChange={(next) => onChange({ ...data, [key]: next })}
        />
      ))}
    </div>
  );
}

interface FieldProps {
  fieldKey: string;
  label: string;
  value: unknown;
  readOnly: boolean;
  onChange: (value: unknown) => void;
}

function Field(props: FieldProps) {
  const { value } = props;

  if (Array.isArray(value)) return <ListField {...props} items={value} />;
  if (value && typeof value === 'object') {
    return <GroupField {...props} value={value as Record<string, unknown>} />;
  }
  return <ScalarField {...props} />;
}

function ScalarField({ fieldKey, label, value, readOnly, onChange }: FieldProps) {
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
          className="h-4 w-4 accent-rose-500"
        />
        {label}
      </label>
    );
  }

  const caption = (
    <label htmlFor={id} className={labelClass}>
      {label}
    </label>
  );

  if (fieldKey === 'stars') {
    return (
      <div>
        {caption}
        <select
          id={id}
          className={inputClass}
          value={Number(value) || HOTEL_STARS[0]}
          disabled={readOnly}
          onChange={(e) => onChange(Number(e.target.value))}
        >
          {HOTEL_STARS.map((n) => (
            <option key={n} value={n}>
              {'★'.repeat(n)} ({n})
            </option>
          ))}
        </select>
      </div>
    );
  }

  if (fieldKey === 'platform') {
    const current = String(value ?? '');
    const options = SOCIAL_PLATFORMS.includes(current) || !current
      ? SOCIAL_PLATFORMS
      : [current, ...SOCIAL_PLATFORMS];
    return (
      <div>
        {caption}
        <select
          id={id}
          className={inputClass}
          value={current}
          disabled={readOnly}
          onChange={(e) => onChange(e.target.value)}
        >
          {options.map((platform) => (
            <option key={platform} value={platform}>
              {platform}
            </option>
          ))}
        </select>
      </div>
    );
  }

  if (fieldKey === 'hex') {
    return (
      <div>
        {caption}
        <input
          id={id}
          type="color"
          className="block h-9 w-full cursor-pointer rounded border border-gray-300"
          value={typeof value === 'string' && value ? value : '#000000'}
          disabled={readOnly}
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
    );
  }

  if (typeof value === 'number') {
    return (
      <div>
        {caption}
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

  const text = typeof value === 'string' ? value : '';
  const long = text.length > 80 || text.includes('\n');
  return (
    <div>
      {caption}
      {long ? (
        <textarea
          id={id}
          rows={3}
          className={inputClass}
          value={text}
          readOnly={readOnly}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <input
          id={id}
          type="text"
          className={inputClass}
          value={text}
          readOnly={readOnly}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
      {hint}
    </div>
  );
}

function GroupField({
  label,
  value,
  readOnly,
  onChange,
}: Omit<FieldProps, 'value'> & { value: Record<string, unknown> }) {
  return (
    <fieldset className={groupClass}>
      <legend className={legendClass}>{label}</legend>
      {Object.entries(value).map(([key, child]) => (
        <Field
          key={key}
          fieldKey={key}
          label={fieldLabel(key)}
          value={child}
          readOnly={readOnly}
          onChange={(next) => onChange({ ...value, [key]: next })}
        />
      ))}
    </fieldset>
  );
}

function ListField({
  fieldKey,
  label,
  items,
  readOnly,
  onChange,
}: FieldProps & { items: unknown[] }) {
  const singular = itemLabel(fieldKey);
  const lower = singular.charAt(0).toLowerCase() + singular.slice(1);

  const setItem = (index: number, next: unknown) =>
    onChange(items.map((item, i) => (i === index ? next : item)));

  const removeButton = (index: number) =>
    readOnly ? null : (
      <button
        type="button"
        aria-label={`Eliminar ${lower} ${index + 1}`}
        onClick={() => onChange(items.filter((_, i) => i !== index))}
        className="rounded-lg px-2 py-1 text-xs font-medium text-gray-500 hover:bg-red-50 hover:text-red-600"
      >
        Eliminar
      </button>
    );

  return (
    <fieldset className={groupClass}>
      <legend className={legendClass}>{label}</legend>
      {items.length === 0 && <p className="text-xs text-gray-400">Sin elementos.</p>}

      {items.map((item, index) => {
        const itemName = `${singular} ${index + 1}`;

        if (item && typeof item === 'object' && !Array.isArray(item)) {
          const entries = Object.entries(item as Record<string, unknown>);
          return (
            <fieldset key={index} className="space-y-3 rounded-lg bg-gray-50 p-3">
              <legend className="sr-only">{itemName}</legend>
              <div className="flex items-center justify-between">
                <span aria-hidden className="text-xs font-medium text-gray-500">
                  {itemName}
                </span>
                {removeButton(index)}
              </div>
              {entries.map(([key, child]) => (
                <Field
                  key={key}
                  fieldKey={key}
                  label={fieldLabel(key)}
                  value={child}
                  readOnly={readOnly}
                  onChange={(next) => setItem(index, { ...(item as object), [key]: next })}
                />
              ))}
            </fieldset>
          );
        }

        return (
          <div key={index} className="flex items-end gap-2">
            <div className="flex-1">
              <Field
                fieldKey={fieldKey}
                label={itemName}
                value={item}
                readOnly={readOnly}
                onChange={(next) => setItem(index, next)}
              />
            </div>
            {removeButton(index)}
          </div>
        );
      })}

      {!readOnly && (
        <button
          type="button"
          onClick={() => onChange([...items, newListItem(fieldKey, items)])}
          className="rounded-lg border border-dashed border-rose-300 px-3 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
        >
          Agregar {lower}
        </button>
      )}
    </fieldset>
  );
}
