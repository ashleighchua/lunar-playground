'use client';

import { useState } from 'react';
import { sectionConfigs, type SectionConfig } from '@/lib/sectionConfig';

export const FREE_SECTIONS = ['operating-system', 'core-drives'];

interface SectionPickerProps {
  viewedSections: Set<string>;
  onSelect: (sectionId: string) => void;
}

export function SectionPicker({ viewedSections, onSelect }: SectionPickerProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {sectionConfigs.map((section) => {
        const isFree = FREE_SECTIONS.includes(section.id);
        return (
          <SectionCard
            key={section.id}
            section={section}
            viewed={viewedSections.has(section.id)}
            locked={!isFree}
            onSelect={() => isFree ? onSelect(section.id) : undefined}
          />
        );
      })}
    </div>
  );
}

function SectionCard({
  section,
  viewed,
  locked,
  onSelect,
}: {
  section: SectionConfig;
  viewed: boolean;
  locked: boolean;
  onSelect: () => void;
}) {
  const [redirecting, setRedirecting] = useState(false);

  const handleUnlock = async () => {
    setRedirecting(true);
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId: 'natal-chart' }),
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      }
    } catch {
      setRedirecting(false);
    }
  };

  if (locked) {
    return (
      <div className="text-left bg-card/60 rounded-2xl border border-ink/5 overflow-hidden relative">
        <div className="flex">
          <div className="w-1 flex-shrink-0" style={{ backgroundColor: section.accentColor, opacity: 0.3 }} />
          <div className="flex-1 p-5">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <span className="text-lg text-ink/25">
                  {section.planetSymbol}
                </span>
                <span className="font-serif text-lg text-ink/40">{section.title}</span>
              </div>
              <svg className="w-4 h-4 text-ink/25 flex-shrink-0 ml-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
            </div>
            <p className="text-xs text-ink-soft mb-1">{section.subtitle}</p>
            <p className="text-sm text-ink/30 leading-relaxed mb-3">{section.description}</p>
            <button
              onClick={handleUnlock}
              disabled={redirecting}
              className="text-xs text-clay-deep hover:text-clay-deep transition-colors disabled:opacity-50"
            >
              {redirecting ? 'Redirecting...' : 'Get the full reading \u2192'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <button
      onClick={onSelect}
      className="text-left bg-card rounded-2xl border border-ink/5 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all overflow-hidden group cursor-pointer"
    >
      <div className="flex">
        <div className="w-1 flex-shrink-0" style={{ backgroundColor: section.accentColor }} />
        <div className="flex-1 p-5">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <span className="text-lg" style={{ color: section.accentColor }}>
                {section.planetSymbol}
              </span>
              <span className="font-serif text-lg text-ink">{section.title}</span>
            </div>
            {viewed && (
              <span className="text-sage text-sm flex-shrink-0 ml-2">{'\u2713'}</span>
            )}
          </div>
          <p className="text-xs text-ink-soft mb-1">{section.subtitle}</p>
          <p className="text-sm text-ink/70 leading-relaxed mb-3">{section.description}</p>
          <span className="text-xs text-clay-deep group-hover:text-clay-deep transition-colors">
            Read more &rarr;
          </span>
        </div>
      </div>
    </button>
  );
}
