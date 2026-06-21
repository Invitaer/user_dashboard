'use client';

import { useState } from 'react';
import { EVENT_TYPES } from '@/types';
import type { WizardFormData } from './page';

const EVENT_TYPE_DISPLAY: Record<string, { emoji: string; label: string }> = {
  wedding: { emoji: '💒', label: 'Wedding' },
  birthday: { emoji: '🎂', label: 'Birthday' },
  baby_shower: { emoji: '👶', label: 'Baby Shower' },
  general: { emoji: '🎊', label: 'General' },
  xv_años: { emoji: '🎉', label: 'XV Años' },
};

interface Props {
  formData: WizardFormData;
  setFormData: (data: WizardFormData) => void;
  onNext: () => void;
}

export default function Step1({ formData, setFormData, onNext }: Props) {
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleSelect = (eventType: string) => {
    setFormData({ ...formData, eventType });
    setValidationError(null);
  };

  const handleNext = () => {
    if (!formData.eventType) {
      setValidationError('Please select an event type to continue.');
      return;
    }
    onNext();
  };

  return (
    <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-200">
      <h2 className="mb-1 text-xl font-bold text-gray-900">What kind of event is it?</h2>
      <p className="mb-6 text-sm text-gray-500">Select the type that best describes your celebration.</p>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {EVENT_TYPES.map((type) => {
          const display = EVENT_TYPE_DISPLAY[type] ?? { emoji: '🎊', label: type };
          const isSelected = formData.eventType === type;
          return (
            <button
              key={type}
              type="button"
              onClick={() => handleSelect(type)}
              className={`flex flex-col items-center gap-2 rounded-xl border-2 p-4 transition-colors ${
                isSelected
                  ? 'border-rose-500 bg-rose-50 text-rose-700'
                  : 'border-gray-200 bg-white text-gray-700 hover:border-rose-200 hover:bg-rose-50'
              }`}
            >
              <span className="text-3xl">{display.emoji}</span>
              <span className="text-xs font-medium">{display.label}</span>
            </button>
          );
        })}
      </div>

      {validationError && (
        <p role="alert" className="mt-4 text-sm text-red-600">
          {validationError}
        </p>
      )}

      <div className="mt-6 flex justify-end">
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
