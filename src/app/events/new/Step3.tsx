'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { eventsApi } from '@/lib/api';
import type { WizardFormData } from './page';

interface Props {
  formData: WizardFormData;
  onBack: () => void;
}

export default function Step3({ formData, onBack }: Props) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleConfirm = async () => {
    setIsSubmitting(true);
    setError(null);
    try {
      await eventsApi.create({
        name: formData.name,
        slug: formData.slug,
        date: formData.date,
        eventType: formData.eventType,
        ...(formData.location ? { location: formData.location } : {}),
      });
      router.replace('/');
    } catch (err: unknown) {
      const status = (err as { status?: number }).status;
      if (status === 409) {
        setError('Slug already taken — please go back and change it.');
      } else {
        setError(err instanceof Error ? err.message : 'Failed to create event. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const rows: Array<{ label: string; value: string | undefined }> = [
    { label: 'Event type', value: formData.eventType?.replace('_', ' ') },
    { label: 'Name', value: formData.name },
    { label: 'Date', value: formData.date },
    { label: 'Location', value: formData.location || '—' },
    { label: 'Slug', value: formData.slug },
  ];

  return (
    <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-200">
      <h2 className="mb-1 text-xl font-bold text-gray-900">Confirm your event</h2>
      <p className="mb-6 text-sm text-gray-500">Review the details before creating.</p>

      <dl className="divide-y divide-gray-100">
        {rows.map(({ label, value }) => (
          <div key={label} className="flex justify-between py-3">
            <dt className="text-sm font-medium capitalize text-gray-500">{label}</dt>
            <dd className="text-sm text-gray-900">{value}</dd>
          </div>
        ))}
      </dl>

      {error && (
        <div role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="mt-6 flex justify-between">
        <button
          type="button"
          onClick={onBack}
          disabled={isSubmitting}
          className="rounded-lg border border-gray-300 px-6 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
        >
          Back
        </button>
        <button
          type="button"
          onClick={handleConfirm}
          disabled={isSubmitting}
          className="rounded-lg bg-rose-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
        >
          {isSubmitting ? 'Creating...' : 'Confirm'}
        </button>
      </div>
    </div>
  );
}
