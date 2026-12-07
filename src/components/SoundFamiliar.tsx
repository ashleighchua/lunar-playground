'use client';

import { useState, type CSSProperties } from 'react';
import Image from 'next/image';
import Link from 'next/link';

// The questions people bring, each answered the way Ashleigh would in a DM and
// pointed at the reading that looks at it. Copy is from the approved prototype.
const FAM = [
  { t: 'Should I move?', c: 'var(--clay)', a: 'Some places make you feel like yourself. Others slowly drain you. Your relocation lines show which is which, before you pack a box.', r: 'Relocation Report', id: 'astrocartography', g: '☍' },
  { t: 'Why do I feel stuck?', c: 'var(--moon)', a: 'Real talk, it might not be you. It might be where you are. Some places quietly press on the parts of your chart that need room.', r: 'Relocation Report', id: 'astrocartography', g: '☽' },
  { t: 'Tokyo or London?', c: 'var(--mist)', a: 'Different places bring out different sides of you, and not at random. Put both cities side by side and see what each one turns up in you.', r: 'Relocation Report', id: 'astrocartography', g: '◈' },
  { t: 'Same relationship, again?', c: 'var(--sage)', a: 'There’s a pattern. Your chart shows what you’re drawn to and why. Once you see it, you can actually break it.', r: 'Natal Chart Reading', id: 'natal-chart', g: '♡' },
  { t: 'Wrong job, every time?', c: 'var(--clay-soft)', a: 'Some work fits how you’re built. Some really doesn’t. Your chart shows how you like to work, so you can stop forcing it.', r: 'Natal Chart Reading', id: 'natal-chart', g: '⬡' },
  { t: 'Who am I, really?', c: 'var(--sage-soft)', a: 'Your chart won’t tell you who to be. It shows what you’re already made of, so you can stop arguing with it.', r: 'Natal Chart Reading', id: 'natal-chart', g: '☉' },
];

/**
 * A night band: a numbered list of questions on the left (text rows with hairline
 * dividers, deliberately not chat bubbles), and on the right a small message
 * window where the chosen question plays out as a short thread with Ashleigh.
 */
export function SoundFamiliar() {
  const [i, setI] = useState(0);
  const f = FAM[i];

  return (
    <section id="familiar" className="tlp-fam px-6 pt-20 pb-[88px] max-[900px]:px-5">
      <div className="famgrid">
        <div>
          <p className="tlp-eyebrow mb-2.5 text-sage">The questions people bring me</p>
          <h2 className="mb-[22px] text-[44px] leading-[1.08] font-[350] text-night-text max-[900px]:text-[clamp(28px,7vw,44px)]">
            Sound <i className="text-moon">familiar?</i>
          </h2>
          <ol className="qs" role="tablist" aria-label="Questions">
            {FAM.map((q, k) => (
              <li key={q.t} role="presentation">
                <button
                  type="button"
                  role="tab"
                  id={`fam-tab-${k}`}
                  aria-selected={k === i}
                  aria-controls="fam-panel"
                  className={'q' + (k === i ? ' on' : '')}
                  style={{ '--qc': q.c } as CSSProperties}
                  onClick={() => setI(k)}
                >
                  <span className="n">{String(k + 1).padStart(2, '0')}</span>
                  <span className="t">{q.t}</span>
                  <span className="ar" aria-hidden="true">
                    →
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </div>

        <div className="phone" id="fam-panel" role="tabpanel" aria-labelledby={`fam-tab-${i}`} aria-live="polite">
          <div className="bar">
            <Image src="/Images/ashleigh-face.jpg" alt="" width={40} height={40} />
            <span>
              <b className="font-semibold">Ashleigh</b>
              <small>usually replies within a day</small>
            </span>
          </div>
          {/* key remounts the thread so the bubbles animate in again for each question */}
          <div className="thread" key={i}>
            <div className="you" style={{ '--qc': f.c } as CSSProperties}>
              {f.t}
            </div>
            <div className="me">
              <p>{f.a}</p>
            </div>
            <div className="me tag">
              <span className="tlp-sym" aria-hidden="true">
                {f.g}
              </span>{' '}
              This is what the <b className="font-semibold text-ink">{f.r}</b> looks at.{' '}
              <Link href={`/shop#${f.id}`}>See it →</Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
