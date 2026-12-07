'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';

interface NavigationProps {
  currentPage?: 'home' | 'your-chart' | 'today' | 'transit' | 'compatibility' | 'astrocartography' | 'blog' | 'about' | 'shop' | 'reviews' | 'faq' | 'explore' | 'bazi' | 'numerology' | 'human-design' | 'chinese-zodiac';
}

const links = [
  { href: '/', label: 'Explore', key: 'explore' },
  { href: '/shop', label: 'Readings', key: 'shop' },
  { href: '/blog', label: 'Journal', key: 'blog' },
  { href: '/about', label: 'About', key: 'about' },
  { href: '/reviews', label: 'Reviews', key: 'reviews' },
  { href: '/faq', label: 'FAQ', key: 'faq' },
] as const;

/** Logo in a night disc + Fraunces wordmark. Shared with the Footer so both read as one brand mark. */
export function BrandMark({ size = 38 }: { size?: number }) {
  return (
    <>
      <span className="lg" style={{ width: size, height: size }}>
        <Image src="/Images/logo.png" alt="" width={160} height={120} priority />
      </span>
      The Lunar Playground
    </>
  );
}

/**
 * Translucent paper bar: quiet links with a clay underline on the active one,
 * and one ink "Get a reading" pill. Below 900px the links fold into a menu
 * (the prototype simply hides them; a real site still needs them reachable).
 */
export function Navigation({ currentPage }: NavigationProps) {
  const [open, setOpen] = useState(false);
  const active = currentPage === 'home' ? 'explore' : currentPage;

  return (
    <nav className="tlp-nav is-sticky flex-col items-stretch gap-0 max-[900px]:px-3.5 max-[900px]:py-3" aria-label="Main">
      <div className="mx-auto flex w-full max-w-[1120px] items-center justify-between gap-5 max-[900px]:gap-2">
        <Link href="/" className="tlp-brand max-[900px]:gap-2 max-[900px]:text-[15px] max-[900px]:[&_.lg]:!h-8 max-[900px]:[&_.lg]:!w-8" aria-label="The Lunar Playground, home">
          <BrandMark />
        </Link>

        <ul className="max-[900px]:!hidden">
          {links.map((l) => (
            <li key={l.key}>
              <Link
                href={l.href}
                className={'l' + (active === l.key ? ' is-active' : '')}
                aria-current={active === l.key ? 'page' : undefined}
              >
                {l.label}
              </Link>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-1">
          <Link href="/shop" className="tlp-btn tlp-btn--primary tlp-btn--sm">
            Get a reading
          </Link>
          <button
            type="button"
            onClick={() => setOpen(!open)}
            className="min-[901px]:hidden inline-flex h-9 w-9 items-center justify-center rounded-full text-ink hover:bg-paper-soft"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            aria-controls="mobile-menu"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
              {open ? <path d="M18 6L6 18M6 6l12 12" /> : <path d="M4 8h16M4 16h16" />}
            </svg>
          </button>
        </div>
      </div>

      {open && (
        <div id="mobile-menu" className="min-[901px]:hidden mx-auto w-full max-w-[1120px] border-t border-line pt-3 pb-1 mt-3">
          <div className="flex flex-col">
            {links.map((l) => (
              <Link
                key={l.key}
                href={l.href}
                onClick={() => setOpen(false)}
                aria-current={active === l.key ? 'page' : undefined}
                className={`py-2.5 font-serif text-lg ${active === l.key ? 'text-ink italic' : 'text-ink-soft'}`}
              >
                {l.label}
              </Link>
            ))}
          </div>
        </div>
      )}
    </nav>
  );
}
