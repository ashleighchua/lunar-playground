'use client';

import { useEffect, useState } from 'react';
import { CatGuide } from '@/components/site/CatGuide';
import { useReducedMotion } from '@/components/site/useReducedMotion';

const QUESTIONS: [string, string][] = [
  ['Should I', 'move?'],
  ['Why do I feel', 'stuck?'],
  ['Where would I actually', 'thrive?'],
];
const CYCLE_MS = 4200;

// A real star pattern (Cancer), small, unlabelled and close to the moon: decoration
// is a real constellation or a planet on its orbit, never randomly scattered dots.
const STARS: [number, number][] = [
  [0, 96],
  [38, 62],
  [44, 30],
  [40, 0],
  [86, 50],
];
const STAR_LINES: [number, number][] = [
  [0, 1],
  [1, 2],
  [2, 3],
  [1, 4],
];

/** window.scrollY, throttled to one update per animation frame. */
function useScrollY(enabled: boolean) {
  const [y, setY] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => setY(window.scrollY));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(raf);
    };
  }, [enabled]);
  return enabled ? y : 0;
}

export function HomeHero() {
  const reduce = useReducedMotion();
  const [q, setQ] = useState(0);
  const [paused, setPaused] = useState(false);
  // Scroll progress, capped so nothing drifts out of frame on long pages.
  const p = Math.min(useScrollY(!reduce), 900);

  useEffect(() => {
    if (paused || reduce) return;
    const t = setInterval(() => setQ((v) => (v + 1) % QUESTIONS.length), CYCLE_MS);
    return () => clearInterval(t);
  }, [paused, reduce]);

  return (
    <section
      id="top"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className="relative overflow-hidden px-12 pt-[88px] pb-[150px] text-night-text max-[900px]:px-5 max-[900px]:pt-14 max-[900px]:pb-[130px]"
      style={{ background: 'var(--gradient-dusk)' }}
    >
      <div className="relative mx-auto grid max-w-[1120px] grid-cols-[1.1fr_0.9fr] items-center gap-12 max-[900px]:grid-cols-1 max-[900px]:gap-4">
        <div style={{ transform: `translateY(${p * 0.12}px)`, opacity: Math.max(0, 1 - p / 700) }}>
          <p className="tlp-eyebrow mb-5 text-sage">Relocation astrology and natal readings</p>
          <h1 className="m-0 min-h-[2.05em] text-[76px] leading-[1.02] font-light tracking-[-0.01em] text-night-text max-[900px]:text-[clamp(34px,9vw,56px)]">
            <span key={q} aria-hidden="true" className="block" style={{ animation: 'tlpFadeUp 600ms var(--ease-soft)' }}>
              {QUESTIONS[q][0]} <i className="text-moon">{QUESTIONS[q][1]}</i>
            </span>
            <span className="sr-only">{QUESTIONS.map(([a, b]) => `${a} ${b}`).join(' ')}</span>
          </h1>
          <p className="mt-[22px] mb-0 max-w-[440px] text-lg leading-[1.6] text-night-text-soft">
            {/* One sentence per line: wrapped mid-sentence, "might." was left alone on line two. */}
            <span className="block">Your chart won’t change your life.</span>
            <span className="block">What you do with it might.</span>
          </p>
          <div className="mt-8 flex flex-wrap gap-3.5">
            <a href="#readings" className="tlp-btn tlp-btn--moon tlp-btn--lg">
              See the readings
            </a>
            <a href="#familiar" className="tlp-btn tlp-btn--ghostLight tlp-btn--lg">
              Sound familiar?
            </a>
          </div>
        </div>

        <div
          className="tlp-sky-art max-[900px]:!h-[280px] max-[900px]:[&_.r1]:!h-[250px] max-[900px]:[&_.r1]:!w-[250px] max-[900px]:[&_.r2]:!h-[180px] max-[900px]:[&_.r2]:!w-[180px] max-[900px]:[&_.moonball]:!h-[130px] max-[900px]:[&_.moonball]:!w-[130px] max-[900px]:[&_.shade]:!left-9 max-[900px]:[&_.shade]:!h-[124px] max-[900px]:[&_.shade]:!w-[124px] max-[900px]:[&_.constellation]:!left-[calc(50%-150px)] max-[900px]:[&_.constellation]:!top-[calc(50%-150px)]"
          aria-hidden="true"
        >
          {/* Centring uses the individual `translate` property: it composes before the
              CSS `rotate` orbit animation, so the ring spins about its own centre.
              Folding it into `transform` rotated the offset too and threw the rings off the moon. */}
          <div className="ring r1" style={{ translate: '-50% -50%', transform: `rotate(${p * 0.04}deg)` }}>
            <span className="planet" style={{ background: 'var(--sage)' }} />
          </div>
          <div className="ring r2" style={{ translate: '-50% -50%', transform: `rotate(${-p * 0.06}deg)` }}>
            <span className="planet" style={{ background: 'var(--clay)', width: 9, height: 9 }} />
          </div>
          <div className="moonwrap" style={{ transform: `translate(-50%,-50%) translateY(${p * 0.35}px) rotate(${p * 0.03}deg)` }}>
            <div className="moonball">
              <div className="shade" style={{ transform: `translateX(${Math.min(p * 0.05, 40)}px)` }} />
            </div>
          </div>
          <svg className="constellation" viewBox="-10 -10 110 120" style={{ transform: `translateY(${-p * 0.15}px)` }}>
            {STAR_LINES.map(([a, b], i) => (
              <line key={i} x1={STARS[a][0]} y1={STARS[a][1]} x2={STARS[b][0]} y2={STARS[b][1]} style={{ animationDelay: `${0.4 + i * 0.25}s` }} />
            ))}
            {STARS.map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r={i === 2 ? 3.2 : 2.4} style={{ animationDelay: `${i * 0.6}s` }} />
            ))}
          </svg>
        </div>
      </div>

      {/* Curved paper horizon the cat walks along. */}
      <svg aria-hidden="true" viewBox="0 0 1440 120" preserveAspectRatio="none" className="absolute right-0 -bottom-px left-0 block h-[120px] w-full">
        <path d="M0 120 L0 70 C360 0 1080 0 1440 70 L1440 120 Z" fill="var(--paper)" />
      </svg>
      <div
        className="tlp-walker absolute bottom-[62px] z-[4] max-[900px]:!right-3.5 max-[900px]:!left-auto"
        style={{ left: `calc(50% + ${100 - Math.min(p * 0.3, 140)}px)` }}
      >
        <CatGuide px={5} bubbleAlign="right" />
      </div>
    </section>
  );
}
