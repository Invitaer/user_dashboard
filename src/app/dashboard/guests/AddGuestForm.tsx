'use client';

import { useState } from 'react';
import { guestsApi } from '@/lib/api';
import type { Guest } from '@/types';

interface Props {
  eventId: string;
  onGuestAdded: (guest: Guest) => void;
}

export default function AddGuestForm({ eventId, onGuestAdded }: Props) {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);

    // Client-side validation: email required
    if (!email.trim()) {
      setEmailError('Email is required.');
      return;
    }
    setEmailError(null);

    setIsSubmitting(true);
    try {
      const guest = await guestsApi.create(eventId, {
        name: `${firstName.trim()} ${lastName.trim()}`,
        phone: '',
        email: email.trim(),
      });
      onGuestAdded(guest);
      setFirstName('');
      setLastName('');
      setEmail('');
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Failed to add guest.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="rounded-xl border border-gray-200 bg-gray-50 p-4">
      <h3 className="mb-3 text-sm font-semibold text-gray-700">Add a guest</h3>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <label htmlFor="firstName" className="block text-xs font-medium text-gray-600">
            First name
          </label>
          <input
            id="firstName"
            type="text"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            placeholder="Sofia"
            required
            className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-rose-500"
          />
        </div>
        <div>
          <label htmlFor="lastName" className="block text-xs font-medium text-gray-600">
            Last name
          </label>
          <input
            id="lastName"
            type="text"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            placeholder="Martínez"
            required
            className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-rose-500"
          />
        </div>
        <div>
          <label htmlFor="guestEmail" className="block text-xs font-medium text-gray-600">
            Email <span className="text-red-500">*</span>
          </label>
          <input
            id="guestEmail"
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (emailError) setEmailError(null);
            }}
            placeholder="sofia@example.com"
            className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-rose-500"
          />
          {emailError && (
            <p role="alert" className="mt-1 text-xs text-red-600">
              {emailError}
            </p>
          )}
        </div>
      </div>
      {serverError && (
        <p role="alert" className="mt-2 text-sm text-red-600">
          {serverError}
        </p>
      )}
      <div className="mt-3 flex justify-end">
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
        >
          {isSubmitting ? 'Adding...' : 'Add Guest'}
        </button>
      </div>
    </form>
  );
}
