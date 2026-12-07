import Image from 'next/image';
import Link from 'next/link';
import { Navigation } from '@/components/Navigation';
import { Footer } from '@/components/Footer';
import { HomeHero } from '@/components/HomeHero';
import { SoundFamiliar } from '@/components/SoundFamiliar';
import { ReviewsMarquee } from '@/components/ReviewsMarquee';
import { HomeEmailCapture } from '@/components/ui/HomeEmailCapture';
import { ProductCard } from '@/components/site/ProductCard';
import { products } from '@/data/products';

// "by hand" from the prototype copy is dropped: the $15 readings are generated and
// fact-checked automatically, so the claim would not be true for most orders.
const STEPS = [
  { n: '1', t: 'Share your birth details', d: 'Date, time and place. If you have a few cities in mind, add those too.', tone: 'sun' },
  { n: '2', t: 'I map your chart', d: 'Calculated from precise planetary positions and checked against your real chart.', tone: 'moon' },
  { n: '3', t: 'Your reading arrives', d: 'A PDF in your inbox, with a 30-day plan at the end so it doesn\'t just sit in your downloads.', tone: 'rising' },
];

const sectionTitle = 'm-0 text-center text-[44px] leading-[1.1] font-[350] tracking-[-0.01em] max-[900px]:text-[clamp(28px,7vw,44px)]';

export default function HomePage() {
  const readings = ['natal-chart', 'astrocartography', 'relocation-birth-chart']
    .map((id) => products.find((p) => p.id === id))
    .filter((p) => p !== undefined);
  const miniCourse = products.find((p) => p.id === 'mini-course');

  return (
    <div className="flex min-h-screen flex-col bg-paper">
      <Navigation currentPage="explore" />

      <main className="flex-1">
        <HomeHero />

        {/* Readings */}
        <section id="readings" className="tlp-rise mx-auto max-w-[1120px] px-12 pt-14 pb-[72px] max-[900px]:px-5">
          <p className="tlp-eyebrow mb-2.5 text-center text-clay-deep">Two readings, or both together</p>
          <h2 className={sectionTitle}>
            Choose where to <i className="text-clay-deep">begin</i>
          </h2>
          <p className="mx-auto mt-3.5 mb-11 max-w-[520px] text-center text-[17px] text-ink-soft">
            One to understand yourself. One to know where to go. Or get both in one.
          </p>
          <div className="grid grid-cols-3 gap-6 max-[900px]:grid-cols-1">
            {readings.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
          {miniCourse && (
            <p className="mt-8 text-center text-[15px] text-ink-soft">
              Not ready to buy?{' '}
              <Link href={`/shop#${miniCourse.id}`} className="text-clay-deep underline underline-offset-[3px]">
                Learn to read it yourself for {miniCourse.price}.
              </Link>
            </p>
          )}
        </section>

        <SoundFamiliar />

        {/* How a reading works */}
        <section className="tlp-rise bg-paper-soft px-12 py-[72px] max-[900px]:px-5">
          <div className="mx-auto max-w-[1040px]">
            <h2 className={sectionTitle}>
              How a reading <i className="text-moon-ink">works</i>
            </h2>
            <ol className="mt-11 grid grid-cols-3 gap-7 p-0 max-[900px]:grid-cols-1">
              {STEPS.map((s) => (
                <li key={s.n} className={`tone-${s.tone} list-none text-center`}>
                  <div
                    className="tlp-leaf mx-auto mb-[18px] h-24 w-[84px] font-serif text-[34px]"
                    style={{ background: 'var(--t-fill)', color: 'var(--t-ink)', fontFamily: 'var(--font-display)' }}
                    aria-hidden="true"
                  >
                    {s.n}
                  </div>
                  <h3 className="mb-2 text-[22px]">{s.t}</h3>
                  <p className="m-0 text-[15px] text-ink-soft">{s.d}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Why I do this */}
        <section className="tlp-rise mx-auto max-w-[1120px] px-12 py-20 max-[900px]:px-5">
          <div className="relative grid grid-cols-[240px_1fr] items-center gap-12 overflow-hidden rounded-feature bg-night px-14 py-[52px] text-night-text-soft max-[900px]:grid-cols-1 max-[900px]:gap-8 max-[900px]:px-6 max-[900px]:py-8">
            <div className="tlp-storyphoto">
              <Image
                src="/Images/ashleigh-portrait.jpg"
                alt="Ashleigh, eyes closed, smiling over a birthday cake"
                width={480}
                height={580}
                sizes="240px"
              />
            </div>
            <div>
              <p className="tlp-eyebrow mb-3.5 text-moon">Why I do this</p>
              <p className="m-0 font-serif text-[30px] leading-[1.3] font-light text-night-text max-[900px]:text-[24px]">
                “I moved across the world because my chart nudged me toward it. Sounded unhinged. <i className="text-moon">It worked.</i>”
              </p>
              <p className="mt-[18px] mb-6 text-base">Now I help people figure out if that pull they feel is real, before they act on it.</p>
              <Link href="/about" className="tlp-btn tlp-btn--ghostLight">
                Read my story
              </Link>
            </div>
          </div>
        </section>

        <ReviewsMarquee />

        <section className="tlp-rise mx-auto max-w-[760px] px-12 pb-24 max-[900px]:px-5">
          <HomeEmailCapture />
        </section>
      </main>

      <Footer />
    </div>
  );
}
