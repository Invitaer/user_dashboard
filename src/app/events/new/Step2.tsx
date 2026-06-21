'use client';

import { useState } from 'react';
import slugify from 'slugify';
import type { WizardFormData } from './page';

interface Props {
  formData: WizardFormData;
  setFormData: (data: WizardFormData) => void;
  onNext: () => void;
  onBack: () => void;
}

export default function Step2({ formData, setFormData, onNext, onBack }: Props) {
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleNameChange = (name: string) => {
    const autoSlug = slugify(name, { lower: true, strict: true });
    setFormData({ ...formData, name, slug: autoSlug });
    setErrors((prev) => ({ ...prev, name: '', slug: '' }));
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!formData.name.trim()) newErrors.name = 'Event name is required.';
    if (!formData.date) newErrors.date = 'Event date is required.';
    if (!formData.slug.trim()) newErrors.slug = 'Slug is required.';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (validate()) onNext();
  };

  return (
    <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-200">
      <h2 className="mb-1 text-xl font-bold text-gray-900">Tell us about your event</h2>
      <p className="mb-6 text-sm text-gray-500">Fill in the basic details.</p>

      <div className="space-y-4">
        {/* Name */}
        <div>
          <label htmlFor="name" className="block text-sm font-medium text-gray-700">
            Event name <span className="text-red-500">*</span>
          </label>
          <input
            id="name"
            type="text"
            value={formData.name}
            onChange={(e) => handleNameChange(e.target.value)}
            placeholder="Sofia & Juan's Wedding"
            className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-rose-500 focus:ring-1 focus:ring-rose-500"
          />
          {errors.name && (
            <p role="alert" className="mt-1 text-xs text-red-600">
              {errors.name}
            </p>
          )}
        </div>

        {/* Date */}
        <div>
          <label htmlFor="date" className="block text-sm font-medium text-gray-700">
            Date <span className="text-red-500">*</span>
          </label>
          <input
            id="date"
            type="date"
            value={formData.date}
            onChange={(e) => {
              setFormData({ ...formData, date: e.target.value });
              setErrors((prev) => ({ ...prev, date: '' }));
            }}
            className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-rose-500 focus:ring-1 focus:ring-rose-500"
          />
          {errors.date && (
            <p role="alert" className="mt-1 text-xs text-red-600">
              {errors.date}
            </p>
          )}
        </div>

        {/* Location (optional) */}
        <div>
          <label htmlFor="location" className="block text-sm font-medium text-gray-700">
            Location <span className="text-gray-400 text-xs">(optional)</span>
          </label>
          <input
            id="location"
            type="text"
            value={formData.location}
            onChange={(e) => setFormData({ ...formData, location: e.target.value })}
            placeholder="Buenos Aires, Argentina"
            className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-rose-500 focus:ring-1 focus:ring-rose-500"
          />
        </div>

        {/* Slug */}
        <div>
          <label htmlFor="slug" className="block text-sm font-medium text-gray-700">
            URL slug <span className="text-red-500">*</span>
          </label>
          <input
            id="slug"
            type="text"
            value={formData.slug}
            onChange={(e) => {
              setFormData({ ...formData, slug: e.target.value });
              setErrors((prev) => ({ ...prev, slug: '' }));
            }}
            placeholder="sofia-juan-wedding"
            className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 font-mono text-sm outline-none focus:border-rose-500 focus:ring-1 focus:ring-rose-500"
          />
          <p className="mt-1 text-xs text-gray-400">Auto-filled from event name. You can edit it.</p>
          {errors.slug && (
            <p role="alert" className="mt-1 text-xs text-red-600">
              {errors.slug}
            </p>
          )}
        </div>
      </div>

      <div className="mt-6 flex justify-between">
        <button
          type="button"
          onClick={onBack}
          className="rounded-lg border border-gray-300 px-6 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          Back
        </button>
        <button
          type="button"
          onClick={handleNext}
          className="rounded-lg bg-rose-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-rose-700"
        >
          Next
        </button>
      </div>
    </div>
  );
}
