'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

/**
 * Sections marked `.tlp-rise` start 24px low and transparent; this sets
 * `data-in` as each scrolls into view (0.8s rise + fade, see dusk-garden.css).
 * Mounted once in the root layout and re-run on every client navigation,
 * because a new page brings new `.tlp-rise` nodes the old observer never saw.
 * Reduced motion is handled in CSS (`.tlp-rise` is shown immediately).
 *
 * A data attribute rather than a class: React re-applies `className` when a
 * server-rendered section is reconciled again, which silently wiped an
 * `.is-in` class and left sections invisible. React never touches attributes
 * it did not render.
 */
export function RiseObserver() {
  const pathname = usePathname();

  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>('.tlp-rise:not([data-in])'));
    if (!('IntersectionObserver' in window)) {
      els.forEach((el) => el.setAttribute('data-in', ''));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.setAttribute('data-in', '');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [pathname]);

  return null;
}
