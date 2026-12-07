import Link from 'next/link';
import { Navigation } from '@/components/Navigation';
import { Footer } from '@/components/Footer';
import { CheckoutButton } from '@/components/CheckoutButton';
import { ProductCard } from '@/components/site/ProductCard';
import { MysticDivider } from '@/components/site/MysticDivider';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/Accordion';
import { products } from '@/data/products';

export const metadata = {
  title: 'Readings | The Lunar Playground',
  description: 'A natal chart reading, a relocation report, or both together. Plus a $5 course to read your own chart. No jargon.',
};

const READING_IDS = ['natal-chart', 'astrocartography', 'relocation-birth-chart'];

const QUESTIONS = [
  { q: 'How long does delivery take?', a: 'Every paid reading, plus the Read Your Own Chart course, is delivered instantly.' },
  {
    q: 'What do I need to provide?',
    a: 'Your date of birth, time of birth (as accurate as possible), and place of birth. For relocation readings, it helps to know cities you’re interested in.',
  },
];

export default function ShopPage() {
  // The prototype shows three cards (natal, relocation, course). The combined
  // reading was priced after it was drawn, so the three readings share the row
  // and the course gets its own quieter card underneath instead of being dropped.
  const readings = READING_IDS.map((id) => products.find((p) => p.id === id)).filter((p) => p !== undefined);
  const course = products.find((p) => p.id === 'mini-course');

  return (
    <div className="flex min-h-screen flex-col bg-paper">
      <Navigation currentPage="shop" />

      <main className="flex-1">
        <section className="tlp-rise mx-auto max-w-[720px] px-6 pt-20 pb-10 text-center max-[900px]:px-5 max-[900px]:pt-14">
          <p className="tlp-eyebrow mb-3.5 text-clay-deep">The readings</p>
          <h1 className="mb-4 text-[56px] leading-[1.05] font-light tracking-[-0.01em] max-[900px]:text-[clamp(34px,9vw,56px)]">
            Know yourself, or know <i className="text-clay-deep">where to go.</i>
          </h1>
          <p className="m-0 text-lg text-ink-soft">No jargon. Just the answer you came for.</p>
        </section>

        <section className="tlp-rise mx-auto max-w-[1120px] px-12 pt-6 pb-[72px] max-[900px]:px-5">
          <div className="grid grid-cols-3 items-stretch gap-6 max-[900px]:grid-cols-1">
            {readings.map((p) => (
              <ProductCard key={p.id} product={p} showFeatures />
            ))}
          </div>

          {course && (
            <article id={course.id} className="tlp-card tone-rising mt-6 grid grid-cols-[auto_1fr_auto] items-center gap-6 p-6 max-[900px]:grid-cols-1 max-[900px]:gap-4">
              <div className="tlp-leaf h-[72px] w-[64px] text-[26px]" style={{ background: 'var(--t-fill)', color: 'var(--t-ink)' }} aria-hidden="true">
                ☽
              </div>
              <div>
                <h3 className="mb-1 text-[22px] leading-[1.2]">{course.title}</h3>
                <p className="m-0 text-[13.5px] font-semibold text-sage-deep">{course.subtitle}</p>
                <p className="mt-1.5 mb-0 text-sm text-ink-soft">{course.description}</p>
              </div>
              <div className="flex items-center gap-4 max-[900px]:justify-between">
                <span className="font-serif text-2xl">{course.price}</span>
                <CheckoutButton productId={course.id} label={course.ctaText} className="tlp-btn tlp-btn--sm tlp-btn--outline" />
              </div>
            </article>
          )}
        </section>

        <div className="mx-auto max-w-[720px] px-12 max-[900px]:px-5">
          <MysticDivider tone="sage" />
        </div>

        <section className="tlp-rise mx-auto max-w-[680px] px-6 pt-16 pb-24 max-[900px]:px-5">
          <h2 className="mb-7 text-center text-[34px] font-[350]">Common questions</h2>
          <Accordion type="single" collapsible>
            {QUESTIONS.map((item, i) => (
              <AccordionItem key={item.q} value={`q-${i}`}>
                <AccordionTrigger>{item.q}</AccordionTrigger>
                <AccordionContent>{item.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
          <div className="mt-7 text-center">
            <Link href="/faq" className="tlp-btn tlp-btn--outline">
              View all questions
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
