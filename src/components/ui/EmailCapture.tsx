'use client';

import { useState, useEffect } from 'react';
import { cn } from '@/lib/utils';

export interface ChartMetadata {
  birthDate?: string;
  birthTime?: string;
  birthPlace?: string;
  sunSign?: string;
  moonSign?: string;
  risingSign?: string;
  birthMoonPhase?: string;
  chineseZodiac?: string;
  lifePathNumber?: number;
}

interface EmailCaptureProps {
  headline?: string;
  description?: string;
  buttonText?: string;
  tags?: string[];
  metadata?: ChartMetadata;
  variant?: 'inline' | 'card' | 'minimal';
  className?: string;
  onSuccess?: () => void;
  showDisclaimer?: boolean;
}

export function EmailCapture({
  headline = "Stay connected",
  description = "Get notified when new features are available.",
  buttonText = "Join the list",
  tags = [],
  metadata,
  variant = 'card',
  className,
  onSuccess,
  showDisclaimer = false,
}: EmailCaptureProps) {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [optInNotes, setOptInNotes] = useState(true);

  useEffect(() => {
    const subscribed = localStorage.getItem('subscribed');
    if (subscribed === 'true') {
      setIsSubscribed(true);
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email || !email.includes('@')) {
      setErrorMessage('Please enter a valid email address');
      setStatus('error');
      return;
    }

    setStatus('loading');
    setErrorMessage('');

    try {
      const response = await fetch('/api/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, tags, metadata }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Something went wrong');
      }

      setStatus('success');
      localStorage.setItem('subscribed', 'true');
      setIsSubscribed(true);
      onSuccess?.();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Something went wrong');
      setStatus('error');
    }
  };

  if (isSubscribed && status !== 'success') {
    return (
      <div className={cn('text-center py-4', className)}>
        <p className="text-ink-soft text-sm">You&apos;re on the list. We&apos;ll be in touch.</p>
      </div>
    );
  }

  if (status === 'success') {
    return (
      <div className={cn('text-center py-6 animate-fade-in-up', className)}>
        <div className="w-12 h-12 rounded-full bg-sage-fill flex items-center justify-center mx-auto mb-4">
          <svg className="w-6 h-6 text-sage-deep" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <p className="text-ink font-semibold mb-1">You&apos;re on the list</p>
        <p className="text-ink-soft text-sm">We&apos;ll let you know when there&apos;s something new.</p>
      </div>
    );
  }

  const formContent = (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3">
        <label htmlFor="email-capture" className="sr-only">Email address</label>
        <input
          id="email-capture"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="your@email.com"
          className={cn('tlp-input flex-1', status === 'error' && '!border-[color:var(--error)]')}
          disabled={status === 'loading'}
        />
        <button
          type="submit"
          disabled={status === 'loading'}
          className="tlp-btn tlp-btn--primary"
        >
          {status === 'loading' ? 'Sending...' : buttonText}
        </button>
      </div>

      {showDisclaimer && (
        <label className="flex items-center justify-center gap-2 cursor-pointer mt-4">
          <input
            type="checkbox"
            checked={optInNotes}
            onChange={(e) => setOptInNotes(e.target.checked)}
            className="w-4 h-4 accent-[color:var(--sage-deep)]"
          />
          <span className="text-sm text-ink-soft">
            Also receive occasional notes from Lunar Playground
          </span>
        </label>
      )}

      {status === 'error' && errorMessage && (
        <p className="text-sm text-[color:var(--error)] text-center animate-fade-in">
          {errorMessage}
        </p>
      )}
    </form>
  );

  if (variant === 'minimal') {
    return (
      <div className={cn('max-w-md mx-auto', className)}>
        {formContent}
      </div>
    );
  }

  if (variant === 'inline') {
    return (
      <div className={cn('max-w-xl mx-auto', className)}>
        {headline && (
          <p className="text-ink-soft mb-4 text-center">{headline}</p>
        )}
        {formContent}
      </div>
    );
  }

  return (
    <div className={cn(
      'tlp-email max-w-xl mx-auto',
      className
    )}>
      {headline && (
        <h3 className="text-center">{headline}</h3>
      )}
      {description && (
        <p className="text-center">{description}</p>
      )}
      {formContent}
    </div>
  );
}
