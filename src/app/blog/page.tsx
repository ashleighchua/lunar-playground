'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Navigation } from '@/components/Navigation';
import { Footer } from '@/components/Footer';
import { blogPosts, type BlogPost } from '@/content/blog';

type Group = 'all' | 'birth' | 'relocation' | 'practical' | 'cross';

/**
 * Each post category folds into one of the prototype's four filters and takes
 * that filter's tone (Big Three colours + mist for the other systems).
 * Compatibility reads as birth-chart work; BaZi, numerology, Human Design and
 * the Chinese zodiac all sit under "Cross-system".
 */
const CATEGORY: Record<BlogPost['category'], { group: Exclude<Group, 'all'>; tone: string; glyph: string; label: string }> = {
  'birth chart': { group: 'birth', tone: 'sun', glyph: '☉', label: 'Birth chart' },
  compatibility: { group: 'birth', tone: 'sun', glyph: '♡', label: 'Compatibility' },
  astrocartography: { group: 'relocation', tone: 'moon', glyph: '☍', label: 'Relocation' },
  practical: { group: 'practical', tone: 'rising', glyph: '✧', label: 'Practical' },
  bazi: { group: 'cross', tone: 'mist', glyph: '☯', label: 'BaZi' },
  numerology: { group: 'cross', tone: 'mist', glyph: '⬡', label: 'Numerology' },
  'human-design': { group: 'cross', tone: 'mist', glyph: '◈', label: 'Human Design' },
  'chinese-zodiac': { group: 'cross', tone: 'mist', glyph: '☯', label: 'Chinese zodiac' },
  'cross-system': { group: 'cross', tone: 'mist', glyph: '◈', label: 'Cross-system' },
};

const TABS: { value: Group; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'birth', label: 'Birth chart' },
  { value: 'relocation', label: 'Relocation' },
  { value: 'practical', label: 'Practical' },
  { value: 'cross', label: 'Cross-system' },
];

function PostCard({ post }: { post: BlogPost }) {
  const c = CATEGORY[post.category];
  return (
    <Link href={`/blog/${post.slug}`} className="block h-full text-ink no-underline">
      <article className={`tlp-card tlp-product tone-${c.tone} h-full !p-[18px]`}>
        <div className="tlp-arch !h-[120px] !text-[30px]" aria-hidden="true">
          {c.glyph}
        </div>
        <div className="mt-1 mb-1.5 flex items-center gap-2.5">
          <span className="tlp-eyebrow text-[color:var(--t-ink)]">{c.label}</span>
          <span className="text-[12.5px] text-ink-muted">{post.readingTime} read</span>
        </div>
        <h2 className="mb-1.5 text-xl leading-[1.25]">{post.title}</h2>
        <p className="desc !m-0 line-clamp-3">{post.description}</p>
        <span className="mt-3 text-[13.5px] font-semibold text-[color:var(--t-ink)]">Read the post →</span>
      </article>
    </Link>
  );
}

export default function BlogPage() {
  const [group, setGroup] = useState<Group>('all');
  const shown = blogPosts.filter((p) => group === 'all' || CATEGORY[p.category].group === group);

  return (
    <div className="flex min-h-screen flex-col bg-paper">
      <Navigation currentPage="blog" />

      <main className="flex-1">
        <section className="tlp-rise mx-auto max-w-[720px] px-6 pt-20 pb-8 text-center max-[900px]:px-5 max-[900px]:pt-14">
          <p className="tlp-eyebrow mb-3.5 text-sage-deep">The journal</p>
          <h1 className="mb-4 text-[56px] leading-[1.05] font-light max-[900px]:text-[clamp(34px,9vw,56px)]">
            Notes from the <i className="text-sage-deep">playground</i>
          </h1>
          <p className="mb-7 text-[17px] text-ink-soft">
            Honest breakdowns of how this stuff actually works. Charts, transits, timing, and the things nobody tells you.
          </p>
          <div className="tlp-tabs flex-wrap justify-center" role="tablist" aria-label="Filter posts">
            {TABS.map((t) => (
              <button
                key={t.value}
                type="button"
                role="tab"
                aria-selected={group === t.value}
                aria-controls="journal-posts"
                className={'tlp-tab' + (group === t.value ? ' is-active' : '')}
                onClick={() => setGroup(t.value)}
              >
                {t.label}
              </button>
            ))}
          </div>
        </section>

        <section
          id="journal-posts"
          role="tabpanel"
          className="tlp-rise mx-auto grid max-w-[1120px] grid-cols-3 gap-6 px-12 pt-4 pb-16 max-[1000px]:grid-cols-2 max-[640px]:grid-cols-1 max-[900px]:px-5"
        >
          {shown.map((post) => (
            <PostCard key={post.slug} post={post} />
          ))}
        </section>

        <section className="tlp-rise mx-auto max-w-[640px] px-6 pb-24 max-[900px]:px-5">
          <div className="rounded-feature bg-moon-fill px-9 py-10 text-center max-[900px]:px-6">
            <p className="tlp-eyebrow mb-2.5 text-moon-ink">Free tool</p>
            <h2 className="mb-2.5 text-[32px] font-[350] max-[900px]:text-[26px]">Ready to explore your chart?</h2>
            <p className="mb-[22px] text-ink-soft">
              Generate your free personalised birth report and discover your Big Three, core drives, and more.
            </p>
            <Link href="/birth-report" className="tlp-btn tlp-btn--primary">
              Generate your birth report
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
