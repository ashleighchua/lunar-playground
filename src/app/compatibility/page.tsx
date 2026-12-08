'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Navigation } from '@/components/Navigation';
import { Footer } from '@/components/Footer';
import { renderZodiacIcon } from '@/components/icons/ZodiacIcons';
import {
  ZodiacSign,
  zodiacSigns,
  signDates,
  signElements,
  signDescriptions,
  getCompatibility,
  compatibilityFaqs,
} from '@/lib/data/compatibility-data';

// Element tints match the report's chart wheel (render/chartWheel.ts): fire = clay,
// earth = sage, air = mist, water = gold.
const ELEMENT_BG: Record<string, string> = {
  Fire: '#F6E4DB',
  Earth: '#E6ECE2',
  Air: '#EEF2F4',
  Water: '#F5EEDC',
};

const ELEMENT_BORDER: Record<string, string> = {
  Fire: '#C7765A',
  Earth: '#8FA58A',
  Air: '#8AA0B4',
  Water: '#C9A45C',
};

export default function Compatibility2Page() {
  const [sign1, setSign1] = useState<ZodiacSign | null>(null);
  const [sign2, setSign2] = useState<ZodiacSign | null>(null);
  const [pageState, setPageState] = useState<'selection' | 'loading' | 'results'>('selection');
  const [loadingStep, setLoadingStep] = useState(0);
  const [loadingPhase, setLoadingPhase] = useState(0);
  const [email, setEmail] = useState('');
  const [subscribeToNewsletter, setSubscribeToNewsletter] = useState(true);
  const [emailSent, setEmailSent] = useState(false);
  const [emailSending, setEmailSending] = useState(false);

  const moonPhases = ['🌑', '🌒', '🌓', '🌔', '🌕', '🌖', '🌗', '🌘'];
  const loadingSteps = [
    'Comparing elemental energies...',
    'Reading relationship dynamics...',
    'Mapping your compatibility...',
  ];

  // Loading animation
  useEffect(() => {
    if (pageState !== 'loading') return;

    const phaseInterval = setInterval(() => {
      setLoadingPhase(prev => (prev + 1) % moonPhases.length);
    }, 200);

    const stepInterval = setInterval(() => {
      setLoadingStep(prev => Math.min(prev + 1, loadingSteps.length - 1));
    }, 1000);

    const timer = setTimeout(() => {
      setPageState('results');
    }, 3500);

    return () => {
      clearInterval(phaseInterval);
      clearInterval(stepInterval);
      clearTimeout(timer);
    };
  }, [pageState]);

  const handleSignClick = (sign: ZodiacSign) => {
    if (!sign1) {
      setSign1(sign);
    } else if (!sign2) {
      setSign2(sign);
      setLoadingStep(0);
      setLoadingPhase(0);
      setPageState('loading');
    }
  };

  const handleReset = () => {
    setSign1(null);
    setSign2(null);
    setPageState('selection');
    setLoadingStep(0);
    setLoadingPhase(0);
    setEmail('');
    setEmailSent(false);
    setSubscribeToNewsletter(true);
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !sign1 || !sign2 || !compatibility) return;

    setEmailSending(true);

    try {
      const response = await fetch('/api/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: email,
          type: 'compatibility',
          subscribe: subscribeToNewsletter,
          data: {
            person1: {
              name: sign1,
              moonEmoji: signElements[sign1].symbol,
            },
            person2: {
              name: sign2,
              moonEmoji: signElements[sign2].symbol,
            },
            moonCompatibility: compatibility.overview,
            elementCompatibility: `${sign1} (${signElements[sign1].element}) and ${sign2} (${signElements[sign2].element}) - ${compatibility.level} compatibility at ${compatibility.percentage}%`,
            overallReading: `Strengths: ${compatibility.strengths.join('. ')}. Tips: ${compatibility.tips.join('. ')}`,
          },
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to send email');
      }

      setEmailSent(true);
    } catch (error) {
      console.error('Email send error:', error);
    } finally {
      setEmailSending(false);
    }
  };

  const compatibility = sign1 && sign2 ? getCompatibility(sign1, sign2) : null;

  return (
    <div className="min-h-screen bg-paper flex flex-col">
      <Navigation currentPage="compatibility" />

      <main className="flex-1">
        {/* Hero */}
        <section className="container-editorial pt-8 pb-12 md:pt-12 md:pb-16">
          <div className="max-w-2xl">
            <h1 className="font-serif text-4xl md:text-5xl lg:text-6xl text-ink leading-[1.1] tracking-tight">
              Compatibility
            </h1>
            <p className="mt-6 text-lg text-ink-soft leading-relaxed">
              {!sign1
                ? 'Select your zodiac sign to begin.'
                : !sign2
                ? 'Now select their sign.'
                : `${sign1} & ${sign2}`}
            </p>
          </div>
        </section>

        {/* Divider */}
        <div className="container-editorial">
          <div className="h-px bg-ink/10" />
        </div>

        {/* Sign Selection */}
        {pageState === 'selection' && (
          <section className="container-editorial pt-8 pb-12 md:pt-12 md:pb-16 min-h-[60vh]">
            {sign1 && (
              <button
                onClick={handleReset}
                className="text-sm text-ink-soft hover:text-ink transition-colors mb-12"
              >
                ← Start over
              </button>
            )}
            <div className="max-w-4xl w-full mx-auto flex flex-col items-center min-h-[50vh]">

              {/* Selected signs display */}
              {sign1 && (
                <div className="flex items-center justify-center gap-8 mb-12">
                  <div className="flex flex-col items-center">
                    <div className="w-24 h-24 rounded-full flex items-center justify-center text-paper" style={{ backgroundColor: ELEMENT_BORDER[signElements[sign1].element] || '#6A6C78' }}>
                      {renderZodiacIcon(sign1, 48)}
                    </div>
                    <p className="mt-3 font-serif text-xl text-ink">{sign1}</p>
                    <p className="text-sm text-ink-soft">{signElements[sign1].element}</p>
                  </div>
                  <div className="text-center">
                    <span className="text-4xl text-ink-soft">&</span>
                  </div>
                  <div className="flex flex-col items-center">
                    <div className="w-24 h-24 rounded-full border-2 border-dashed border-sage-deep/40 flex items-center justify-center text-ink-soft text-2xl">
                      ?
                    </div>
                    <p className="mt-3 font-serif text-xl text-ink-soft">Their sign</p>
                    <p className="text-sm text-transparent">.</p>
                  </div>
                </div>
              )}

              <h2 className="font-serif text-2xl text-ink mb-8 text-center">
                {!sign1 ? 'Choose your sign' : 'Choose their sign'}
              </h2>

              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-4 justify-items-center">
                {zodiacSigns.map((sign) => {
                  const isSelected = sign === sign1;
                  const element = signElements[sign].element;
                  const bg = ELEMENT_BG[element] || '#F3EEE4';
                  const border = ELEMENT_BORDER[element] || '#6A6C78';

                  return (
                    <button
                      key={sign}
                      onClick={() => handleSignClick(sign)}
                      className={`group flex flex-col items-center p-4 rounded-lg transition-all w-full ${
                        isSelected
                          ? 'ring-2 ring-offset-2 ring-offset-paper'
                          : 'hover:scale-105'
                      }`}
                      style={{
                        backgroundColor: bg,
                        borderColor: isSelected ? border : 'transparent',
                        ...(isSelected ? { ringColor: border } as React.CSSProperties : {}),
                      }}
                    >
                      <div className="mb-2 text-ink">
                        {renderZodiacIcon(sign, 32)}
                      </div>
                      <p className="text-sm font-medium text-ink">
                        {sign}
                      </p>
                      <p className="text-xs mt-1 text-ink-soft">
                        {signDates[sign]}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* The Twelve Signs (static, always visible) */}
        {pageState === 'selection' && (
          <>
            <div className="container-editorial">
              <div className="h-px bg-ink/10" />
            </div>

            <section className="container-editorial py-12 md:py-16">
              <div className="max-w-2xl mb-10">
                <h2 className="font-serif text-2xl md:text-3xl text-ink mb-4">The Twelve Signs</h2>
                <p className="text-ink-soft leading-relaxed">
                  Compatibility starts with knowing the players. Here&rsquo;s a quick read on each sign&rsquo;s core personality and element.
                </p>
              </div>
              <div className="grid md:grid-cols-2 gap-6 md:gap-8">
                {zodiacSigns.map((sign) => (
                  <div key={sign} className="border-b border-ink/10 pb-6 md:pb-8">
                    <p className="font-serif text-lg text-ink mb-1">
                      <span className="mr-2">{signElements[sign].symbol}</span>
                      {sign}
                    </p>
                    <p className="text-sm text-ink-soft mb-2">
                      {signDates[sign]} &middot; {signElements[sign].element}
                    </p>
                    <p className="text-sm text-ink-soft leading-relaxed">{signDescriptions[sign]}</p>
                  </div>
                ))}
              </div>
            </section>

            <div className="container-editorial">
              <div className="h-px bg-ink/10" />
            </div>

            <section className="container-editorial py-12 md:py-16">
              <div className="max-w-2xl">
                <h2 className="font-serif text-2xl md:text-3xl text-ink mb-8">Common Questions</h2>
                <div className="space-y-8">
                  {compatibilityFaqs.map((item, i) => (
                    <div key={i}>
                      <h3 className="font-serif text-lg text-ink mb-2">{item.q}</h3>
                      <p className="text-ink-soft leading-relaxed">{item.a}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </>
        )}

        {/* Loading */}
        {pageState === 'loading' && (
          <div className="min-h-[80vh] flex flex-col items-center justify-center">
            <div className="text-center max-w-md mx-auto">
              <div className="flex items-center justify-center gap-2 mb-8" style={{ filter: 'saturate(0.3) brightness(1.1)' }}>
                {moonPhases.map((phase, index) => (
                  <span
                    key={index}
                    className={`text-4xl transition-all duration-200 ${
                      index === loadingPhase ? 'opacity-100 scale-125' : index <= loadingPhase ? 'opacity-60' : 'opacity-20'
                    }`}
                  >
                    {phase}
                  </span>
                ))}
              </div>
              <p className="font-serif text-2xl text-ink mb-6">Mapping your cosmos</p>
              <p
                key={loadingStep}
                className="text-sm text-ink mb-4 animate-pulse"
              >
                {loadingSteps[loadingStep]}
              </p>
              <div className="w-48 h-px bg-ink/10 rounded-full overflow-hidden mx-auto">
                <div
                  className="h-full bg-clay/50 transition-all duration-1000 ease-out"
                  style={{ width: `${((loadingStep + 1) / loadingSteps.length) * 100}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Results */}
        {pageState === 'results' && sign1 && sign2 && compatibility && (
          <section className="container-editorial pt-8 pb-12 md:pt-12 md:pb-16">
            <button
              onClick={handleReset}
              className="text-sm text-ink-soft hover:text-ink transition-colors mb-12"
            >
              ← Try another pairing
            </button>
            <div className="max-w-3xl mx-auto">

              {/* Signs header */}
              <div className="flex items-center justify-center gap-8 mb-12">
                <div className="flex flex-col items-center">
                  <div className="w-24 h-24 rounded-full flex items-center justify-center text-paper" style={{ backgroundColor: ELEMENT_BORDER[signElements[sign1].element] || '#6A6C78' }}>
                    {renderZodiacIcon(sign1, 48)}
                  </div>
                  <p className="mt-3 font-serif text-xl text-ink">{sign1}</p>
                  <p className="text-sm text-ink-soft">{signElements[sign1].element}</p>
                </div>
                <div className="text-center">
                  <span className="text-4xl text-ink-soft">&</span>
                </div>
                <div className="flex flex-col items-center">
                  <div className="w-24 h-24 rounded-full flex items-center justify-center text-paper" style={{ backgroundColor: ELEMENT_BORDER[signElements[sign2].element] || '#6A6C78' }}>
                    {renderZodiacIcon(sign2, 48)}
                  </div>
                  <p className="mt-3 font-serif text-xl text-ink">{sign2}</p>
                  <p className="text-sm text-ink-soft">{signElements[sign2].element}</p>
                </div>
              </div>

              {/* Compatibility description */}
              <div className="text-center mb-16">
                <div className="inline-block px-6 py-3 border border-ink/10">
                  <p className="font-serif text-lg text-ink">
                    {compatibility.level === 'High' ? 'Natural Harmony' :
                     compatibility.level === 'Moderate' ? 'Balanced Energy' :
                     'Takes Effort'}
                  </p>
                </div>
              </div>

              {/* Overview */}
              <div className="mb-10">
                <h2 className="font-serif text-xl text-ink mb-4">Overview</h2>
                <p className="text-ink-soft leading-relaxed text-lg">
                  {compatibility.overview}
                </p>
              </div>

              {/* Sign descriptions */}
              <div className="grid md:grid-cols-2 gap-6 mb-10">
                <div className="p-6 rounded-xl border" style={{ backgroundColor: ELEMENT_BG[signElements[sign1].element], borderColor: ELEMENT_BORDER[signElements[sign1].element] + '30' }}>
                  <div className="flex items-center gap-3 mb-3">
                    <span style={{ color: ELEMENT_BORDER[signElements[sign1].element] }}>{renderZodiacIcon(sign1, 22)}</span>
                    <h3 className="font-serif text-base text-ink">{sign1}</h3>
                    <span className="text-xs text-ink-soft ml-auto">{signElements[sign1].element}</span>
                  </div>
                  <p className="text-sm text-ink/70 leading-relaxed">
                    {signDescriptions[sign1]}
                  </p>
                </div>
                <div className="p-6 rounded-xl border" style={{ backgroundColor: ELEMENT_BG[signElements[sign2].element], borderColor: ELEMENT_BORDER[signElements[sign2].element] + '30' }}>
                  <div className="flex items-center gap-3 mb-3">
                    <span style={{ color: ELEMENT_BORDER[signElements[sign2].element] }}>{renderZodiacIcon(sign2, 22)}</span>
                    <h3 className="font-serif text-base text-ink">{sign2}</h3>
                    <span className="text-xs text-ink-soft ml-auto">{signElements[sign2].element}</span>
                  </div>
                  <p className="text-sm text-ink/70 leading-relaxed">
                    {signDescriptions[sign2]}
                  </p>
                </div>
              </div>

              {/* Strengths */}
              <div className="mb-10 p-6 rounded-xl bg-[#F0F5EE] border border-[#5C7A60]/15">
                <h2 className="font-serif text-xl text-ink mb-4 flex items-center gap-2">
                  <span className="text-[#5C7A60]">&#10038;</span> Strengths of This Pairing
                </h2>
                <ul className="space-y-2">
                  {compatibility.strengths.map((strength, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <span className="text-sm text-[#5C7A60] mt-0.5">&#10003;</span>
                      <span className="text-sm text-ink/70 leading-relaxed">{strength}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Areas for Growth */}
              <div className="mb-10 p-6 rounded-xl bg-[#F5F0EE] border border-[#A85560]/15">
                <h2 className="font-serif text-xl text-ink mb-4 flex items-center gap-2">
                  <span className="text-[#A85560]">&#9672;</span> Areas for Growth
                </h2>
                <ul className="space-y-2">
                  {compatibility.challenges.map((challenge, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <span className="text-sm text-[#A85560] mt-0.5">&#9675;</span>
                      <span className="text-sm text-ink/70 leading-relaxed">{challenge}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Tips */}
              <div className="mb-10 p-6 rounded-xl bg-[#EEF0F5] border border-[#4E6A85]/15">
                <h2 className="font-serif text-xl text-ink mb-4 flex items-center gap-2">
                  <span className="text-[#4E6A85]">&#10147;</span> Making It Work
                </h2>
                <ul className="space-y-2">
                  {compatibility.tips.map((tip, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <span className="text-sm text-[#4E6A85] mt-0.5">&#8594;</span>
                      <span className="text-sm text-ink/70 leading-relaxed">{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>

            </div>

              <p className="text-xs text-ink-soft mt-8 text-center">
                This is meant for reflection, not professional guidance. Keep what fits, leave what doesn&apos;t.
              </p>
          </section>
        )}

        {/* CTA */}
        {pageState === 'results' && sign1 && sign2 && compatibility && (
          <section className="container-editorial py-12 md:py-16">
            <div className="max-w-3xl mx-auto">
              <div className="bg-moon-fill rounded-2xl p-8 md:p-12">
                <div className="text-center mb-8">
                  <span className="text-xs tracking-[0.15em] uppercase text-clay-deep">Go deeper</span>
                  <h2 className="font-serif text-3xl md:text-4xl text-ink mt-4 mb-4">
                    Want to know why you love the way you do?
                  </h2>
                  <p className="text-lg text-ink-soft leading-relaxed max-w-lg mx-auto">
                    This free tool compares Sun signs. I don&apos;t do couples readings right now, but if you want to understand your own side of it, the Natal Chart Reading goes through your whole birth chart in plain English and ends with a 30-day plan to put it to use.
                  </p>
                </div>

                <ul className="max-w-sm mx-auto mb-6 space-y-3">
                  <li className="flex items-start gap-2 text-ink/70 text-sm">
                    <span className="text-clay-deep mt-0.5">&#183;</span>
                    Your Sun, Moon and Rising, explained simply
                  </li>
                  <li className="flex items-start gap-2 text-ink/70 text-sm">
                    <span className="text-clay-deep mt-0.5">&#183;</span>
                    What drives you, and how you make decisions
                  </li>
                  <li className="flex items-start gap-2 text-ink/70 text-sm">
                    <span className="text-clay-deep mt-0.5">&#183;</span>
                    How you love, rest and work, and where you get stuck
                  </li>
                  <li className="flex items-start gap-2 text-ink/70 text-sm">
                    <span className="text-clay-deep mt-0.5">&#183;</span>
                    A 30-day plan to try it in real life
                  </li>
                </ul>

                <div className="text-center">
                  <Link
                    href="/shop#natal-chart"
                    className="inline-block px-8 py-3.5 bg-ink text-paper rounded-lg text-sm font-medium hover:bg-night-soft transition-colors"
                  >
                    See the Natal Chart Reading ($15)
                  </Link>
                  <p className="text-xs text-ink-soft mt-4">Arrives in your inbox as a PDF, usually within minutes</p>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Email Results Section */}
        {pageState === 'results' && sign1 && sign2 && compatibility && (
          <section className="container-editorial py-12 md:py-16">
            <div className="max-w-xl mx-auto text-center">
              {!emailSent ? (
                <>
                  <div className="bg-paper-soft rounded-2xl p-8 md:p-10">
                    <h2 className="font-serif text-2xl text-ink mb-4">
                      Save your reading
                    </h2>
                    <p className="text-ink-soft mb-8">
                      Get your {sign1} & {sign2} compatibility sent to your inbox.
                    </p>
                    <form onSubmit={handleEmailSubmit} className="max-w-md mx-auto space-y-4">
                      <div className="flex flex-col sm:flex-row gap-3">
                        <input
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="your@email.com"
                          className="flex-1 px-5 py-4 rounded-lg border border-ink/10 bg-card text-ink placeholder-ink-soft/50 focus:outline-none focus:ring-2 focus:ring-sage-deep/30 focus:border-sage-deep/50 transition-colors"
                          required
                        />
                        <button
                          type="submit"
                          disabled={emailSending}
                          className="px-8 py-4 rounded-lg bg-sage-deep text-white hover:bg-[#A89080] transition-colors disabled:opacity-50 whitespace-nowrap"
                        >
                          {emailSending ? 'Sending...' : 'Send to me'}
                        </button>
                      </div>
                      <label className="flex items-center justify-center gap-2 cursor-pointer mt-4">
                        <input
                          type="checkbox"
                          checked={subscribeToNewsletter}
                          onChange={(e) => setSubscribeToNewsletter(e.target.checked)}
                          className="w-4 h-4 rounded border-ink/20 accent-sage-deep"
                        />
                        <span className="text-sm text-ink-soft">
                          Also receive occasional notes from Lunar Playground
                        </span>
                      </label>
                    </form>
                  </div>
                </>
              ) : (
                <>
                  <h2 className="font-serif text-2xl text-ink mb-4">
                    On its way
                  </h2>
                  <p className="text-ink-soft">
                    Check your inbox for your {sign1} & {sign2} compatibility reading.
                  </p>
                </>
              )}
            </div>
          </section>
        )}

        {/* Also Explore */}
        {pageState === 'results' && (
          <section className="container-editorial pb-8">
            <p className="text-center text-sm text-ink-soft">
              Also explore:{' '}
              <a href="/your-chart" className="text-ink underline underline-offset-2 hover:text-clay-deep transition-colors">Birth Chart</a>
              {' · '}
              <a href="/bazi" className="text-ink underline underline-offset-2 hover:text-clay-deep transition-colors">BaZi</a>
              {' · '}
              <a href="/human-design" className="text-ink underline underline-offset-2 hover:text-clay-deep transition-colors">Human Design</a>
            </p>
          </section>
        )}

        {/* Try another pairing */}
        {pageState === 'results' && (
          <section className="container-editorial pb-12">
            <div className="text-center">
              <button
                onClick={handleReset}
                className="text-sm text-ink-soft hover:text-ink transition-colors"
              >
                ← Try another pairing
              </button>
            </div>
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}
