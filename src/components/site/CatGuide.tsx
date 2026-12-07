'use client';

import { useEffect, useState, type CSSProperties } from 'react';
import { useRouter } from 'next/navigation';
import { useReducedMotion } from './useReducedMotion';

/**
 * The black cat from Ashleigh's portfolio site, walking in profile: sage eyes,
 * clay inner ear and nose, clay collar, gold bell, swaying tail. Drawn on an
 * 84×58 grid; `px` scales it (4 = 84px wide). Shapes match the handoff's
 * design-system/components/src/ui/CatGuide.jsx exactly.
 */
export function CatSprite({ px = 4, blink = false }: { px?: number; blink?: boolean }) {
  const K = 'var(--night-deep)';
  return (
    <svg
      width={21 * px}
      height={14.5 * px}
      viewBox="0 0 84 58"
      aria-hidden="true"
      className="tlp-catsvg"
      style={{ display: 'block', overflow: 'visible' }}
    >
      <ellipse cx={42} cy={55} rx={30} ry={3} fill={K} opacity={0.12} />
      {[20, 28, 50, 58].map((x) => (
        <rect key={x} className="leg" x={x} y={36} width={6} height={15} rx={3} fill={K} />
      ))}
      <path className="tail" d="M16 30 C 5 27, 2 14, 9 5" stroke={K} strokeWidth={5} strokeLinecap="round" fill="none" />
      <ellipse cx={38} cy={32} rx={24} ry={12} fill={K} />
      <path d="M54 15 L55 1 L63 10 Z" fill={K} />
      <path d="M65 10 L73 1 L75 15 Z" fill={K} />
      <circle cx={64} cy={21} r={13} fill={K} />
      <path d="M56.5 12 L57 5 L61 9.5 Z" fill="var(--clay-soft)" />
      {blink ? (
        <>
          <rect x={59.8} y={19.4} width={4.4} height={1.2} rx={0.6} fill="var(--sage-soft)" />
          <rect x={67.8} y={19.4} width={4.4} height={1.2} rx={0.6} fill="var(--sage-soft)" />
        </>
      ) : (
        <>
          <ellipse cx={62} cy={20} rx={2.2} ry={2.8} fill="var(--sage-soft)" />
          <ellipse cx={70} cy={20} rx={2.2} ry={2.8} fill="var(--sage-soft)" />
        </>
      )}
      <circle cx={66.5} cy={25} r={1.3} fill="var(--clay)" />
      <path d="M52 28 Q 57 34 62 32" stroke="var(--clay-deep)" strokeWidth={3} fill="none" strokeLinecap="round" />
      <circle cx={57} cy={34} r={2.6} fill="var(--moon)" />
    </svg>
  );
}

const STORY = [
  'I moved across the world because my chart nudged me toward it.',
  'Sounded unhinged. It worked.',
  'Now I help people figure out if that pull they feel is real, before they act on it.',
];

interface CatGuideProps {
  lines?: string[];
  speaker?: string;
  px?: number;
  dark?: boolean;
  bubbleAlign?: 'left' | 'right';
  /** Where "Read my story" goes on the last line. */
  moreHref?: string;
  moreLabel?: string;
}

/** Tap the cat: it types Ashleigh's story, one line per tap, in a speech bubble. */
export function CatGuide({
  lines = STORY,
  speaker = 'Ashleigh',
  px = 4,
  dark = false,
  bubbleAlign = 'left',
  moreHref = '/about',
  moreLabel = 'Read my story',
}: CatGuideProps) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [idx, setIdx] = useState(0);
  const [typed, setTyped] = useState(0);
  const [blink, setBlink] = useState(false);
  const line = lines[idx] ?? '';
  // Reduced motion: show each line whole instead of typing it out.
  const n = reduce ? line.length : typed;

  useEffect(() => {
    if (reduce) return;
    let off: ReturnType<typeof setTimeout>;
    const t = setInterval(() => {
      setBlink(true);
      off = setTimeout(() => setBlink(false), 180);
    }, 4200);
    return () => {
      clearInterval(t);
      clearTimeout(off);
    };
  }, [reduce]);

  useEffect(() => {
    if (!open || reduce) return;
    const t = setInterval(() => {
      setTyped((v) => {
        if (v >= line.length) {
          clearInterval(t);
          return v;
        }
        return v + 1;
      });
    }, 22);
    return () => clearInterval(t);
  }, [open, idx, line.length, reduce]);

  const done = n >= line.length;
  const last = idx >= lines.length - 1;

  const advance = () => {
    if (!open) {
      setTyped(0);
      setIdx(0);
      setOpen(true);
      return;
    }
    if (!done) {
      setTyped(line.length);
      return;
    }
    if (!last) {
      setTyped(0);
      setIdx(idx + 1);
      return;
    }
    setOpen(false);
    setIdx(0);
  };

  const side: CSSProperties =
    bubbleAlign === 'right'
      ? ({ right: 0, '--tail': 'calc(100% - 60px)' } as CSSProperties)
      : ({ left: 0, '--tail': '48px' } as CSSProperties);

  return (
    <div className="tlp-cat-wrap">
      {open && (
        <div
          className={'tlp-bubble' + (dark ? ' tlp-bubble--dark' : '')}
          style={side}
          onClick={advance}
          role="dialog"
          aria-label={`${speaker}'s story`}
          aria-live="polite"
        >
          <div className="who tlp-eyebrow">{speaker}</div>
          <div className="txt">{line.slice(0, n)}</div>
          <div className="ft">
            <span>
              {idx + 1} of {lines.length}
            </span>
            {done && last && moreHref ? (
              <a
                href={moreHref}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  router.push(moreHref);
                }}
              >
                {moreLabel} →
              </a>
            ) : (
              <span>{done ? (last ? 'Close' : 'Next →') : ''}</span>
            )}
          </div>
        </div>
      )}
      <button
        type="button"
        className="tlp-cat"
        onClick={advance}
        aria-label={open ? 'Next line' : 'Talk to the cat'}
        aria-expanded={open}
      >
        {!open && (
          <span className="hint" aria-hidden="true">
            ✧
          </span>
        )}
        <span className="bob">
          <CatSprite px={px} blink={blink} />
        </span>
      </button>
    </div>
  );
}
