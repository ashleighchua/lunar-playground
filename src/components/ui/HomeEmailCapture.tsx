'use client';

import { useState, useSyncExternalStore } from 'react';

// localStorage 'subscribed' is written after a successful signup so returning
// visitors see the thank-you card instead of the form.
function readSubscribed() {
  try {
    return localStorage.getItem('subscribed') === 'true';
  } catch {
    return false;
  }
}
const noop = () => () => {};

/** "Notes from the playground": the sage newsletter card at the foot of Home. */
export function HomeEmailCapture() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const alreadySubscribed = useSyncExternalStore(noop, readSubscribed, () => false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      setErrorMessage('Add an email so I know where to send it.');
      setStatus('error');
      return;
    }

    setStatus('loading');
    setErrorMessage('');

    try {
      const response = await fetch('/api/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, tags: ['home-page', 'lunar-notes'] }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Something went wrong');
      }

      setStatus('success');
      try {
        localStorage.setItem('subscribed', 'true');
      } catch {
        // Private mode: the thank-you still shows for this visit.
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Something went wrong');
      setStatus('error');
    }
  };

  const done = alreadySubscribed || status === 'success';

  return (
    <div className="tlp-email">
      <div className="tlp-eyebrow text-sage-deep">
        <span className="tlp-sym" aria-hidden="true">☽</span> Once a month, around the new moon
      </div>
      <h3>{done ? 'You’re on the list.' : 'Notes from the playground'}</h3>
      <p>
        {done
          ? 'Look out for the next new moon note in your inbox.'
          : 'What the sky is doing, what I’m noticing, and the odd free tool. No spam, no doom.'}
      </p>
      {!done && (
        <form onSubmit={handleSubmit} noValidate>
          <label htmlFor="home-email" className="sr-only">
            Email address
          </label>
          <input
            id="home-email"
            className="tlp-input"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            disabled={status === 'loading'}
            onChange={(e) => {
              setEmail(e.target.value);
              if (status === 'error') setStatus('idle');
            }}
            aria-invalid={status === 'error' || undefined}
            aria-describedby={status === 'error' ? 'home-email-error' : undefined}
          />
          <button type="submit" className="tlp-btn tlp-btn--primary" disabled={status === 'loading'}>
            {status === 'loading' ? 'Joining…' : 'Join'}
          </button>
        </form>
      )}
      {status === 'error' && errorMessage && (
        <span id="home-email-error" role="alert" className="text-[12.5px] text-[color:var(--error)]">
          {errorMessage}
        </span>
      )}
    </div>
  );
}
