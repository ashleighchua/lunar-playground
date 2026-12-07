'use client';

import { useState } from 'react';
import { CoreDrivesVisual, type CoreDrivePlanet } from '@/components/CoreDrivesVisual';
import {
  mercuryThinking,
  venusConnecting,
  marsActing,
  saturnPressure,
  generateDrivesInteraction,
  generateAlignmentSupport,
} from '@/lib/coreDrives';
import { coreDrivesInsights } from '@/lib/keyInsights';

interface CoreDrivesSectionProps {
  mercurySignName: string | null;
  venusSignName: string | null;
  marsSignName: string | null;
  saturnSignName: string | null;
}

export function CoreDrivesSection({ mercurySignName, venusSignName, marsSignName, saturnSignName }: CoreDrivesSectionProps) {
  const [hoveredCoreDrive, setHoveredCoreDrive] = useState<CoreDrivePlanet | null>(null);

  return (
    <div className="bg-card rounded-2xl border border-ink/5 shadow-sm overflow-hidden">
      {/* Header with accent rail */}
      <div className="flex">
        <div className="w-1 bg-ink-muted" />
        <div className="flex-1 p-6 md:p-8 bg-gradient-to-r from-paper-soft/50 to-transparent">
          <h2 className="font-serif text-2xl text-ink mb-4">Your Core Drives</h2>
          <p className="text-sm text-ink-soft leading-relaxed">
            How you think, connect, act, and grow under pressure
          </p>
        </div>
      </div>

      <div className="p-6 md:p-8 pt-0">
        {/* Core Drives Visual */}
        <CoreDrivesVisual
          mercurySign={mercurySignName}
          venusSign={venusSignName}
          marsSign={marsSignName}
          saturnSign={saturnSignName}
          className="mb-8"
          hoveredPlanet={hoveredCoreDrive}
          onPlanetHover={setHoveredCoreDrive}
        />

        {/* 2x2 Grid of Core Drives */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
          {/* Mercury */}
          <div
            className={`rounded-xl p-5 transition-all duration-200 border cursor-pointer ${
              hoveredCoreDrive === 'mercury'
                ? 'bg-[#B8C4D1] border-[#B8C4D1]'
                : 'bg-card border-ink/5 hover:bg-[#B8C4D1]/30 hover:border-[#B8C4D1]/50'
            }`}
            onMouseEnter={() => setHoveredCoreDrive('mercury')}
            onMouseLeave={() => setHoveredCoreDrive(null)}
          >
            <div className="flex items-center gap-2 mb-3">
              <span className="text-lg text-mist-deep">{'\u263F'}</span>
              <span className="text-xs tracking-wide uppercase text-mist-deep/70">Mercury</span>
              <span className="text-mist-deep/40">&middot;</span>
              <span className="font-serif text-mist-deep">{mercurySignName || '-'}</span>
            </div>
            <p className="text-sm text-ink-soft mb-2">How you think</p>
            {mercurySignName && mercuryThinking[mercurySignName] ? (
              <p className="text-ink/80 text-sm leading-relaxed">{mercuryThinking[mercurySignName]}</p>
            ) : (
              <p className="text-sm text-ink-soft">Requires birth time and place</p>
            )}
          </div>

          {/* Venus */}
          <div
            className={`rounded-xl p-5 transition-all duration-200 border cursor-pointer ${
              hoveredCoreDrive === 'venus'
                ? 'bg-[#E4CCC4] border-[#E4CCC4]'
                : 'bg-card border-ink/5 hover:bg-[#E4CCC4]/30 hover:border-[#E4CCC4]/50'
            }`}
            onMouseEnter={() => setHoveredCoreDrive('venus')}
            onMouseLeave={() => setHoveredCoreDrive(null)}
          >
            <div className="flex items-center gap-2 mb-3">
              <span className="text-lg text-clay-deep">{'\u2640'}</span>
              <span className="text-xs tracking-wide uppercase text-clay-deep/70">Venus</span>
              <span className="text-clay-deep/40">&middot;</span>
              <span className="font-serif text-clay-deep">{venusSignName || '-'}</span>
            </div>
            <p className="text-sm text-ink-soft mb-2">How you connect</p>
            {venusSignName && venusConnecting[venusSignName] ? (
              <p className="text-ink/80 text-sm leading-relaxed">{venusConnecting[venusSignName]}</p>
            ) : (
              <p className="text-sm text-ink-soft">Requires birth time and place</p>
            )}
          </div>

          {/* Mars */}
          <div
            className={`rounded-xl p-5 transition-all duration-200 border cursor-pointer ${
              hoveredCoreDrive === 'mars'
                ? 'bg-[#D4B8A4] border-[#D4B8A4]'
                : 'bg-card border-ink/5 hover:bg-[#D4B8A4]/30 hover:border-[#D4B8A4]/50'
            }`}
            onMouseEnter={() => setHoveredCoreDrive('mars')}
            onMouseLeave={() => setHoveredCoreDrive(null)}
          >
            <div className="flex items-center gap-2 mb-3">
              <span className="text-lg text-[#8B5A3C]">{'\u2642'}</span>
              <span className="text-xs tracking-wide uppercase text-[#8B5A3C]/70">Mars</span>
              <span className="text-[#8B5A3C]/40">&middot;</span>
              <span className="font-serif text-[#8B5A3C]">{marsSignName || '-'}</span>
            </div>
            <p className="text-sm text-ink-soft mb-2">How you act</p>
            {marsSignName && marsActing[marsSignName] ? (
              <p className="text-ink/80 text-sm leading-relaxed">{marsActing[marsSignName]}</p>
            ) : (
              <p className="text-sm text-ink-soft">Requires birth time and place</p>
            )}
          </div>

          {/* Saturn */}
          <div
            className={`rounded-xl p-5 transition-all duration-200 border cursor-pointer ${
              hoveredCoreDrive === 'saturn'
                ? 'bg-[#C4C8CC] border-[#C4C8CC]'
                : 'bg-card border-ink/5 hover:bg-[#C4C8CC]/30 hover:border-[#C4C8CC]/50'
            }`}
            onMouseEnter={() => setHoveredCoreDrive('saturn')}
            onMouseLeave={() => setHoveredCoreDrive(null)}
          >
            <div className="flex items-center gap-2 mb-3">
              <span className="text-lg text-[#5A5E64]">{'\u2644'}</span>
              <span className="text-xs tracking-wide uppercase text-[#5A5E64]/70">Saturn</span>
              <span className="text-[#5A5E64]/40">&middot;</span>
              <span className="font-serif text-[#5A5E64]">{saturnSignName || '-'}</span>
            </div>
            <p className="text-sm text-ink-soft mb-2">How you grow</p>
            {saturnSignName && saturnPressure[saturnSignName] ? (
              <p className="text-ink/80 text-sm leading-relaxed">{saturnPressure[saturnSignName]}</p>
            ) : (
              <p className="text-sm text-ink-soft">Requires birth time and place</p>
            )}
          </div>
        </div>

        {/* Key Insight Callout */}
        {mercurySignName && (
          <div className="mb-6 bg-gradient-to-r from-mist-deep/10 to-mist-deep/5 border-l-4 border-mist-deep rounded-r-xl p-5">
            <div className="flex items-start gap-3">
              <span className="text-mist-deep text-lg mt-0.5">&#9889;</span>
              <div>
                <p className="text-xs tracking-wider uppercase text-mist-deep mb-2">Key Insight</p>
                <p className="text-ink text-sm leading-relaxed font-medium">
                  {coreDrivesInsights[mercurySignName as keyof typeof coreDrivesInsights] ||
                   "Your Mercury placement shapes how you process and communicate. Understanding this is key to working with your natural thinking style."}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Sections when data is available */}
        {mercurySignName && venusSignName && marsSignName && (
          <div className="space-y-6">
            {/* When these work together */}
            <div className="bg-paper-soft rounded-xl p-5">
              <div className="flex items-center gap-2 mb-3">
                <span className="text-ink-muted">&#9881;</span>
                <p className="text-xs font-medium tracking-wide uppercase text-ink-muted">When these work together</p>
              </div>
              <p className="text-ink/80 text-sm leading-relaxed">
                {(() => {
                  const interaction = generateDrivesInteraction(mercurySignName, venusSignName, marsSignName, saturnSignName);
                  return interaction.split('\n\n')[0];
                })()}
              </p>
            </div>

            {/* Aligned vs Misaligned */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-sage-fill rounded-xl p-5">
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-sage-deep">&#10003;</span>
                  <p className="text-xs font-medium tracking-wide uppercase text-sage-deep">Aligned</p>
                </div>
                {(() => {
                  const interaction = generateDrivesInteraction(mercurySignName, venusSignName, marsSignName, saturnSignName);
                  const alignedMatch = interaction.match(/When aligned,\s*([\s\S]+?)(?=\.\s*When misaligned)/);
                  if (alignedMatch) {
                    const text = alignedMatch[1].trim();
                    return <p className="text-ink/80 text-sm leading-relaxed">{text.charAt(0).toUpperCase() + text.slice(1)}.</p>;
                  }
                  return null;
                })()}
              </div>

              <div className="bg-[#F5EBE8] rounded-xl p-5">
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-clay-deep">&#10007;</span>
                  <p className="text-xs font-medium tracking-wide uppercase text-clay-deep">Misaligned</p>
                </div>
                {(() => {
                  const interaction = generateDrivesInteraction(mercurySignName, venusSignName, marsSignName, saturnSignName);
                  const misalignedMatch = interaction.match(/When misaligned,\s*([\s\S]+?)\.(?:\s*\n|$)/);
                  if (misalignedMatch) {
                    const text = misalignedMatch[1].trim();
                    return <p className="text-ink/80 text-sm leading-relaxed">{text.charAt(0).toUpperCase() + text.slice(1)}.</p>;
                  }
                  return null;
                })()}
              </div>
            </div>

            {/* What supports alignment */}
            <div className="bg-paper-soft rounded-xl p-5">
              <div className="flex items-center gap-2 mb-3">
                <span className="text-sage">&#9734;</span>
                <p className="text-xs font-medium tracking-wide uppercase text-ink-muted">What supports alignment</p>
              </div>
              <ul className="space-y-3">
                {generateAlignmentSupport(mercurySignName, venusSignName, marsSignName, saturnSignName).slice(0, 4).map((tip, i) => (
                  <li key={i} className="flex items-start gap-2 text-ink/80 text-sm">
                    <span className="text-sage mt-0.5">&middot;</span>
                    <span className="capitalize">{tip}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
