import Link from 'next/link';
import { BrandMark } from './Navigation';

// One slim row on night, never a link farm (brand book). Privacy and Terms ride
// along in the small print rather than as a second column: they still have to
// be reachable from every page for Stripe checkout.
const links = [
  { name: 'Readings', href: '/shop' },
  { name: 'Free tools', href: '/birth-report' },
  { name: 'Journal', href: '/blog' },
  { name: 'About', href: '/about' },
  { name: 'FAQ', href: '/faq' },
];

export function Footer() {
  return (
    <footer className="tlp-footer mt-auto max-[900px]:!px-5 max-[900px]:!pt-11 max-[900px]:!pb-6">
      <div className="row max-[900px]:justify-center max-[900px]:text-center">
        <Link href="/" className="tlp-brand">
          <BrandMark />
        </Link>
        <nav aria-label="Footer">
          {links.map((l) => (
            <Link key={l.href} href={l.href}>
              {l.name}
            </Link>
          ))}
        </nav>
        <span className="cp">
          &copy; {new Date().getFullYear()} ·{' '}
          <Link href="/privacy" className="!text-night-text-muted hover:!text-moon">Privacy</Link> ·{' '}
          <Link href="/terms" className="!text-night-text-muted hover:!text-moon">Terms</Link>
        </span>
      </div>
    </footer>
  );
}
