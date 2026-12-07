'use client';

import {
  restStyle,
  depletionSigns,
  quickResets,
  deepRestNeeds,
  restMistakes,
} from '@/lib/restRecharge';

interface RestRechargeSectionProps {
  restSign: string; // moonSignName || sunSign.name
}

export function RestRechargeSection({ restSign }: RestRechargeSectionProps) {
  const styleText = restStyle[restSign] || '';
  const styleParagraphs = styleText.split('\n\n').filter(Boolean);
  const depletion = depletionSigns[restSign] || [];
  const resets = quickResets[restSign] || [];
  const deepNeedsText = deepRestNeeds[restSign] || '';
  const mistakeText = restMistakes[restSign] || '';

  return (
    <div className="bg-card rounded-2xl border border-ink/5 shadow-sm overflow-hidden">
      {/* Header with accent rail */}
      <div className="flex">
        <div className="w-1 bg-sage" />
        <div className="flex-1 p-6 md:p-8 bg-gradient-to-r from-sage-fill/50 to-transparent">
          <h2 className="font-serif text-2xl text-ink mb-4">How You Rest & Recharge</h2>
          <p className="text-sm text-ink-soft leading-relaxed">
            What actually restores you based on Moon in {restSign}
          </p>
        </div>
      </div>

      <div className="p-6 md:p-8 pt-0 space-y-6">
        {/* Your recharge style */}
        {styleText && (
          <div className="bg-sage-fill rounded-xl p-5">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-sage-deep">&#9728;</span>
              <p className="text-xs font-medium tracking-wide uppercase text-sage-deep">Your recharge style</p>
            </div>
            <p className="text-ink text-sm leading-relaxed mb-3">
              {styleParagraphs[0]}
            </p>
            {styleParagraphs[1] && (
              <p className="text-ink/80 text-sm leading-relaxed">
                {styleParagraphs[1]}
              </p>
            )}
          </div>
        )}

        {/* Signs of depletion / Quick resets side by side */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {depletion.length > 0 && (
            <div className="bg-[#F5EBE8] rounded-xl p-5">
              <div className="flex items-center gap-2 mb-3">
                <span className="text-clay-deep">&#9888;</span>
                <p className="text-xs font-medium tracking-wide uppercase text-clay-deep">Signs you&apos;re running on empty</p>
              </div>
              <ul className="space-y-3">
                {depletion.map((sign, i) => (
                  <li key={i} className="flex items-start gap-2 text-ink/80 text-sm">
                    <span className="text-clay-soft mt-0.5">&middot;</span>
                    <span>{sign}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {resets.length > 0 && (
            <div className="bg-[#F5F8FA] rounded-xl p-5">
              <div className="flex items-center gap-2 mb-3">
                <span className="text-mist-deep">&#9889;</span>
                <p className="text-xs font-medium tracking-wide uppercase text-[#5B7B9A]">Quick resets</p>
              </div>
              <ul className="space-y-3">
                {resets.map((reset, i) => (
                  <li key={i} className="flex items-start gap-2 text-ink/80 text-sm">
                    <span className="text-mist-deep mt-0.5">&middot;</span>
                    <span>{reset}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Deep rest needs */}
        {deepNeedsText && (
          <div className="bg-paper rounded-xl p-5">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-clay-soft">&#127769;</span>
              <p className="text-xs font-medium tracking-wide uppercase text-ink-muted">When you&apos;re running on empty</p>
            </div>
            <p className="text-ink text-sm leading-relaxed">
              {deepNeedsText}
            </p>
          </div>
        )}

        {/* Rest mistake to avoid */}
        {mistakeText && (
          <div className="bg-[#FEF3E8] rounded-xl p-5">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-clay-deep">&#128161;</span>
              <p className="text-xs font-medium tracking-wide uppercase text-clay-deep">Rest mistake to avoid</p>
            </div>
            <p className="text-ink text-sm leading-relaxed">
              {mistakeText}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
