'use client';

import { useState } from 'react';
import Step1 from './Step1';
import Step2 from './Step2';
import Step3 from './Step3';

export interface WizardFormData {
  eventType: string;
  name: string;
  date: string;
  location: string;
  slug: string;
}

const INITIAL_FORM: WizardFormData = {
  eventType: '',
  name: '',
  date: '',
  location: '',
  slug: '',
};

export default function NewEventPage() {
  const [step, setStep] = useState(0);
  const [formData, setFormData] = useState<WizardFormData>(INITIAL_FORM);

  const onNext = () => setStep((s) => Math.min(s + 1, 2));
  const onBack = () => setStep((s) => Math.max(s - 1, 0));

  return (
    <main className="min-h-screen bg-gradient-to-br from-rose-50 to-pink-50 p-6">
      <div className="mx-auto max-w-xl">
        {/* Progress indicator */}
        <div className="mb-8 flex items-center justify-center gap-2">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className={`h-2 w-16 rounded-full transition-colors ${
                i <= step ? 'bg-rose-600' : 'bg-gray-200'
              }`}
            />
          ))}
        </div>

        {step === 0 && (
          <Step1 formData={formData} setFormData={setFormData} onNext={onNext} />
        )}
        {step === 1 && (
          <Step2 formData={formData} setFormData={setFormData} onNext={onNext} onBack={onBack} />
        )}
        {step === 2 && (
          <Step3 formData={formData} onBack={onBack} />
        )}
      </div>
    </main>
  );
}
