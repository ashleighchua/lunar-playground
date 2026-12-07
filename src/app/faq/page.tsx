'use client';

import { Navigation } from '@/components/Navigation';
import { Footer } from '@/components/Footer';
import { MysticDivider } from '@/components/site/MysticDivider';
import { CatSprite } from '@/components/site/CatGuide';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/Accordion';

const faqCategories = [
  {
    label: 'The free tools',
    tone: 'rising',
    questions: [
      {
        q: 'What can I do on this site for free?',
        a: 'Quite a lot, actually. You can generate a full birth chart report, explore your astrocartography map, check your BaZi (Four Pillars) profile, look up your Human Design type, run your numerology, find your Chinese zodiac animal, check compatibility, and see what transits are hitting your chart right now. All free, no sign-up required.',
      },
      {
        q: 'Do I need my birth time for the free tools?',
        a: 'For the most accurate results, yes. Your birth time determines your Rising sign, house placements, and astrocartography lines. If you don\'t have it, most tools will still work with just your date and location, but some sections will be less precise.',
      },
      {
        q: 'What\'s the difference between the free tools and the paid readings?',
        a: 'The free tools give you automated results based on your birth data. Good starting point. Both paid readings go deeper: calculated from precise planetary positions, with every claim checked against your exact chart before it reaches you.',
      },
    ],
  },
  {
    label: 'The paid readings',
    tone: 'sun',
    questions: [
      {
        q: 'What readings do you offer?',
        a: 'Two. A Natal Chart Reading ($15) for who you are, and a Relocation Report ($15) for where you\'ll thrive. You can get both together for $20, and there\'s a $5 self-guided course if you want to learn to read your own relocation chart. No add-ons.',
      },
      {
        q: 'Who writes the readings?',
        a: 'Both are calculated from precise planetary positions, using a system I built and designed myself, with every line checked against your real chart before it reaches you.',
      },
      {
        q: 'How long does delivery take?',
        a: 'Every paid reading, plus the Read Your Own Chart course, is delivered instantly.',
      },
      {
        q: 'What format do I get?',
        a: 'A PDF you can save, print, or forward to whoever you\'re trying to convince that astrology is real. It has your charts, a map for relocation readings, the written reading, and a 30-day plan at the end so you can try it in real life.',
      },
      {
        q: 'Can I ask follow-up questions after I get my reading?',
        a: 'Yes, always. If something doesn\'t land or you want to dig deeper into a specific part, just reply and I\'ll clarify.',
      },
    ],
  },
  {
    label: 'How this works',
    tone: 'moon',
    questions: [
      {
        q: 'Do you still do BaZi or Human Design readings?',
        a: 'Not as paid readings right now. I\'ve narrowed things down to natal chart and relocation, the two I trust most to actually help. The free BaZi and Human Design tools are still on the site if you want to play around.',
      },
      {
        q: 'Is this the same as a horoscope?',
        a: 'No. Horoscopes use your Sun sign only. This uses your full birth data, Moon, Rising, planetary placements, house positions, so it\'s actually about you, not everyone born under your sign.',
      },
      {
        q: 'What if my results don\'t feel like me?',
        a: 'That happens sometimes. Some insights click immediately, others take a few months to land. It\'s a reflective tool, not a verdict. If something feels off, reach out and we can talk through it.',
      },
    ],
  },
  {
    label: 'Ordering and practical stuff',
    tone: 'mist',
    questions: [
      {
        q: 'What information do I need to provide?',
        a: 'Date of birth, time of birth (as exact as possible), and birth location. For the relocation report, it also helps to mention any cities or regions you\'re curious about.',
      },
      {
        q: 'Can I request specific cities in my relocation reading?',
        a: 'Yes, and I\'d encourage it. If you\'re eyeing particular cities for a move, travel, or remote work, let me know and I\'ll prioritise those in your report.',
      },
      {
        q: 'Do you do live readings or calls?',
        a: 'Not at the moment. All readings are delivered as written PDFs. I find the written format gives you something to come back to and reference over time, which is harder with a live call.',
      },
    ],
  },
];

export default function FAQPage() {
  return (
    <div className="flex min-h-screen flex-col bg-paper">
      <Navigation currentPage="faq" />

      <main className="flex-1">
        <section className="tlp-rise mx-auto max-w-[720px] px-6 pt-20 pb-8 text-center max-[900px]:px-5 max-[900px]:pt-14">
          <p className="tlp-eyebrow mb-3.5 text-clay-deep">Questions</p>
          <h1 className="mb-4 text-[56px] leading-[1.05] font-light max-[900px]:text-[clamp(34px,9vw,56px)]">
            Before you <i className="text-clay-deep">dive in</i>
          </h1>
          <p className="m-0 text-[17px] text-ink-soft">
            The stuff people usually ask before diving in. If your question isn&apos;t covered, just email me.
          </p>
        </section>

        <div className="mx-auto max-w-[720px] px-12 max-[900px]:px-5">
          <MysticDivider />
        </div>

        <section className="tlp-rise mx-auto grid max-w-[680px] gap-11 px-6 pt-12 pb-[72px] max-[900px]:px-5">
          {faqCategories.map((category) => (
            <div key={category.label} className={`tone-${category.tone}`}>
              <p className="tlp-eyebrow mb-3 text-[color:var(--t-ink)]">{category.label}</p>
              <Accordion type="single" collapsible>
                {category.questions.map((item, i) => (
                  <AccordionItem key={item.q} value={`${category.label}-${i}`}>
                    <AccordionTrigger>{item.q}</AccordionTrigger>
                    <AccordionContent>{item.a}</AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>
          ))}
        </section>

        <section className="tlp-rise mx-auto max-w-[680px] px-6 pb-24 max-[900px]:px-5">
          <div className="grid grid-cols-[auto_1fr] items-center gap-7 rounded-feature bg-night px-10 py-11 text-night-text-soft max-[560px]:grid-cols-1 max-[560px]:px-6 max-[560px]:py-8">
            <CatSprite px={4} />
            <div>
              <h2 className="mb-2 text-[30px] font-[350] text-night-text">
                Still <i className="text-moon">curious?</i>
              </h2>
              <p className="mb-5">Ask me anything. I don&apos;t bite and I reply within 24 hours.</p>
              <a href="mailto:thelunarplayground@gmail.com" className="tlp-btn tlp-btn--moon">
                Get in touch
              </a>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
