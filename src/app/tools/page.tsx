import Link from 'next/link';
import type { Metadata } from 'next';
import { Navigation } from '@/components/Navigation';
import { Footer } from '@/components/Footer';
import { MysticDivider } from '@/components/site/MysticDivider';

export const metadata: Metadata = {
  title: 'Free Tools | The Lunar Playground',
  description: 'Free birth chart, relocation map, compatibility, Chinese zodiac, BaZi, numerology, Human Design and moon tools. No sign-up.',
  openGraph: {
    title: 'Free Tools | The Lunar Playground',
    description: 'Free birth chart, relocation map, compatibility and more. No sign-up.',
    images: [{ url: '/Images/og-image.png', width: 1200, height: 630, alt: 'The Lunar Playground' }],
  },
};

type Tone = 'sun' | 'moon' | 'rising' | 'mist';

interface Tool {
  href: string;
  glyph: string;
  name: string;
  /** The question the tool answers, in the reader's words. */
  ask: string;
}

/**
 * Grouped by the question a visitor arrives with, not by astrological system.
 * Each group takes one Big Three tone (brand book): yourself = sun/clay,
 * place = moon/gold, other lenses = rising/sage, the sky right now = mist.
 * Glyphs are the brand's icon set; the old purple PNG icons stay unused.
 */
const GROUPS: { title: string; italic: string; tone: Tone; tools: Tool[] }[] = [
  {
    title: 'Get to know',
    italic: 'yourself',
    tone: 'sun',
    tools: [
      { href: '/your-chart', glyph: '☉', name: 'Birth chart', ask: 'Your Sun, Moon and Rising, and where every planet sat when you were born.' },
      { href: '/birth-report', glyph: '✧', name: 'Birth chart report', ask: 'How you decide, recharge, love and work, in plain English.' },
      { href: '/compatibility', glyph: '♡', name: 'Compatibility', ask: 'Why you click with some people and clash with others.' },
    ],
  },
  {
    title: 'Find your',
    italic: 'place',
    tone: 'moon',
    tools: [{ href: '/astrocartography', glyph: '☍', name: 'Relocation map', ask: 'Where in the world your love, work and growth lines run.' }],
  },
  {
    title: 'Try another',
    italic: 'lens',
    tone: 'rising',
    tools: [
      { href: '/chinese-zodiac', glyph: '✦', name: 'Chinese zodiac', ask: 'Your animal sign and element, and what they say about you.' },
      { href: '/bazi', glyph: '☯', name: 'BaZi', ask: 'Your Four Pillars: which elements you have plenty of, and which you lack.' },
      { href: '/numerology', glyph: '⬡', name: 'Numerology', ask: 'Your Life Path number and the patterns in your birthday.' },
      { href: '/human-design', glyph: '◈', name: 'Human Design', ask: 'Your type, and how you make decisions best.' },
    ],
  },
  {
    title: 'The sky',
    italic: 'right now',
    tone: 'mist',
    tools: [
      { href: '/today', glyph: '☽', name: 'Today’s moon', ask: 'The moon’s phase today and a small note on how to use it.' },
      { href: '/transit', glyph: '☾', name: 'Moon this week', ask: 'Which sign the moon is moving through, and what that tends to stir up.' },
    ],
  },
];

// Columns follow the group size so no card sits alone in a row.
const COLS: Record<number, string> = {
  1: 'grid-cols-1 max-w-[560px]',
  2: 'grid-cols-2 max-w-[760px]',
  3: 'grid-cols-3 max-[1000px]:grid-cols-2',
  4: 'grid-cols-4 max-[1100px]:grid-cols-2',
};

export default function ToolsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-paper">
      <Navigation />

      <main className="flex-1">
        <section className="tlp-rise mx-auto max-w-[720px] px-6 pt-20 pb-8 text-center max-[900px]:px-5 max-[900px]:pt-14">
          <p className="tlp-eyebrow mb-3.5 text-sage-deep">Free tools</p>
          <h1 className="mb-4 text-[56px] leading-[1.05] font-light max-[900px]:text-[clamp(34px,9vw,56px)]">
            Have a <i className="text-sage-deep">play</i>
          </h1>
          <p className="m-0 text-[17px] text-ink-soft">
            No sign-up, no paywall. Enter your birth details once and every tool remembers them.
          </p>
        </section>

        <div className="mx-auto max-w-[720px] px-12 max-[900px]:px-5">
          <MysticDivider tone="sage" />
        </div>

        <div className="mx-auto grid max-w-[1120px] gap-14 px-12 pt-12 pb-16 max-[900px]:px-5">
          {GROUPS.map((g) => (
            <section key={g.title} className={`tlp-rise tone-${g.tone}`} aria-labelledby={`tools-${g.tone}`}>
              <h2 id={`tools-${g.tone}`} className="mb-5 text-[30px] font-[350] max-[900px]:text-[26px]">
                {g.title} <i className="text-[color:var(--t-ink)]">{g.italic}</i>
              </h2>
              <ul className={`m-0 grid list-none gap-5 p-0 max-[600px]:grid-cols-1 ${COLS[g.tools.length] ?? COLS[3]}`}>
                {g.tools.map((t) => (
                  <li key={t.href}>
                    <Link href={t.href} className="tlp-card tlp-product group h-full text-ink no-underline">
                      <div className="flex items-start gap-4">
                        <span
                          className="tlp-leaf h-14 w-12 shrink-0 text-[22px]"
                          style={{ background: 'var(--t-fill)', color: 'var(--t-ink)' }}
                          aria-hidden="true"
                        >
                          {t.glyph}
                        </span>
                        <div className="grid gap-1">
                          <h3 className="m-0 text-[21px] leading-[1.2]">{t.name}</h3>
                          <p className="m-0 text-[14px] leading-[1.5] text-ink-soft">{t.ask}</p>
                        </div>
                      </div>
                      <span className="mt-auto pt-3 text-[13.5px] font-semibold text-[color:var(--t-ink)]">
                        Open the tool <span aria-hidden="true">→</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <section className="tlp-rise mx-auto max-w-[640px] px-6 pb-24 max-[900px]:px-5">
          <div className="rounded-feature bg-night px-9 py-10 text-center text-night-text-soft max-[900px]:px-6">
            <p className="tlp-eyebrow mb-2.5 text-moon">When you want more</p>
            <h2 className="mb-2.5 text-[30px] font-[350] text-night-text max-[900px]:text-[26px]">
              The tools show you the <i className="text-moon">pattern</i>
            </h2>
            <p className="mb-[22px]">A reading goes through your whole chart and ends with what to actually try next.</p>
            <Link href="/shop" className="tlp-btn tlp-btn--moon">
              See the readings
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
