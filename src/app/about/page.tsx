import Link from 'next/link';
import Image from 'next/image';
import type { Metadata } from 'next';
import { Navigation } from '@/components/Navigation';
import { Footer } from '@/components/Footer';
import { CatSprite } from '@/components/site/CatGuide';

export const metadata: Metadata = {
  title: 'About | The Lunar Playground',
  description: 'Hi, I’m Ashleigh. I help people understand themselves and make more intentional choices. Astrology is the tool I’m best at.',
  openGraph: {
    title: 'About | The Lunar Playground',
    description: 'Hi, I’m Ashleigh. I help people understand themselves and make more intentional choices.',
  },
};

// DRAFT copy from the design handoff: confirm with Ashleigh before shipping.
// "Grounded" originally cited Swiss Ephemeris; the engine is astronomy-engine,
// so it is worded without naming a tool.
const VALUES = [
  { t: 'Curious', g: '☽', tone: 'moon', d: 'I use astrology to notice things about myself, and I’d rather you leave with a better question than a fixed answer.' },
  { t: 'Grounded', g: '✧', tone: 'rising', d: 'Every chart is calculated from precise planetary positions and checked against your real chart before it reaches you.' },
  { t: 'Honest', g: '☉', tone: 'sun', d: 'Favourable conditions, never guarantees. If something doesn’t land, tell me and we’ll talk it through.' },
];

export default function AboutPage() {
  return (
    <div className="flex min-h-screen flex-col bg-paper">
      <Navigation currentPage="about" />

      <main className="flex-1">
        <section className="mx-auto grid max-w-[1120px] grid-cols-[0.7fr_1.3fr] items-center gap-14 px-12 pt-20 pb-16 max-[900px]:grid-cols-1 max-[900px]:gap-12 max-[900px]:px-5 max-[900px]:pt-12">
          {/* Portrait capped at ~300px wide on purpose: it sits beside the bio, it is not a hero image. */}
          <div className="tlp-rise relative w-full max-w-[300px] justify-self-center max-[900px]:max-w-[240px]">
            <div className="tlp-leaf h-[375px] overflow-hidden shadow-lift max-[900px]:h-[300px]">
              <Image
                src="/Images/ashleigh-portrait.jpg"
                alt="Ashleigh, eyes closed, smiling over a birthday cake"
                width={600}
                height={750}
                sizes="300px"
                priority
                className="h-full w-full object-cover object-[50%_20%]"
              />
            </div>
            <div className="absolute -right-[22px] -bottom-5">
              <CatSprite px={3} />
            </div>
          </div>

          <div>
            <p className="tlp-eyebrow mb-3.5 text-clay-deep">About</p>
            <h1 className="mb-[22px] text-[52px] leading-[1.05] font-light max-[900px]:text-[clamp(34px,9vw,52px)]">
              Hi, I’m <i className="text-clay-deep">Ashleigh.</i>
            </h1>
            <p className="mb-4 text-lg text-ink-soft">
              I help people make sense of themselves and then make choices on purpose. Astrology happens to be the tool I’m best at.
            </p>
            <p className="mb-4 text-ink-soft">
              I got into it the way most people do. Someone sent me a meme about my sign and I thought, okay wait, that’s annoyingly
              accurate. Then came Sun, Moon and Rising, and suddenly I had words for things I’d felt for years.
            </p>
            <p className="mb-7 text-ink-soft">
              Then I found astrocartography, which did the same thing for place. So I quit my job. Moved countries. Started over in a city my
              chart pointed me toward. And honestly? It did light me up. Years of meditation and a soft spot for psychology keep me honest
              about it: your chart won’t decide anything for you. It shows you where to look, and every reading ends with what to try next.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/shop" className="tlp-btn tlp-btn--primary">
                See the readings
              </Link>
              <Link href="/faq" className="tlp-btn tlp-btn--outline">
                Ask me something
              </Link>
            </div>
          </div>
        </section>

        <section className="tlp-rise bg-paper-soft px-12 py-[72px] max-[900px]:px-5">
          <div className="mx-auto max-w-[1040px]">
            <h2 className="mb-10 text-center text-[40px] font-[350] max-[900px]:text-[clamp(28px,7vw,40px)]">
              What this place is <i className="text-sage-deep">for</i>
            </h2>
            <div className="grid grid-cols-3 gap-6 max-[900px]:grid-cols-1">
              {VALUES.map((v) => (
                <div key={v.t} className={`tlp-card tone-${v.tone} p-[26px]`}>
                  <span
                    className="tlp-sym mb-4 flex h-12 w-12 items-center justify-center rounded-full text-xl"
                    style={{ background: 'var(--t-fill)', color: 'var(--t-ink)' }}
                    aria-hidden="true"
                  >
                    {v.g}
                  </span>
                  <h3 className="mb-2 text-2xl">{v.t}</h3>
                  <p className="m-0 text-[15px] text-ink-soft">{v.d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="tlp-rise mx-auto max-w-[760px] px-12 pt-20 pb-24 text-center max-[900px]:px-5">
          <p className="m-0 font-serif text-[34px] leading-[1.3] font-light max-[900px]:text-[26px]">
            “Astrology isn’t about prediction. <i className="text-clay-deep">It’s about remembering who we are.</i>”
          </p>
        </section>
      </main>

      <Footer />
    </div>
  );
}
