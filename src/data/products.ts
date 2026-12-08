import type { ReportTier } from '@/lib/reportGeneration/orderInput';

export interface Product {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  /** One short line for the home page card, where the full description is too much to scan. */
  hook?: string;
  price: string;
  priceAmount: number; // price in cents for Stripe
  priceNote?: string;
  features: string[];
  ctaText: string;
  badge?: string;
  icon: string;
  /** Present only for products routed through the automated relocation-report pipeline (Phase 5+). */
  reportTier?: ReportTier;
}

export const products: Product[] = [
  {
    id: 'natal-chart',
    title: 'Natal Chart Reading',
    subtitle: 'Who you are at your core',
    description: 'Why you decide, love and burn out the way you do, in plain English. Then a month of small experiments to put it to work.',
    hook: 'Why you decide, love and burn out the way you do.',
    price: '$15',
    priceAmount: 1500,
    features: [
      'Your Sun, Moon and Rising, explained simply',
      'What drives you, and how you make decisions',
      'How you love, rest and work, and where you get stuck',
      'A 30-day plan to try it in real life',
    ],
    ctaText: 'Uncover your core patterns',
    icon: '☉',
    reportTier: 'natal-only',
  },
  {
    id: 'astrocartography',
    title: 'Relocation Report',
    subtitle: 'Find the city where everything clicks',
    description: 'See which cities light up your work, your love life or your growth, and which ones drain you. Then test-drive your favourite before you pack a box.',
    hook: 'Which cities light you up, and which ones drain you.',
    price: '$15',
    priceAmount: 1500,
    features: [
      'Your top 3 cities for what you want, or the ones you\'re already eyeing',
      'Every line running through them, in plain English',
      'What each city is good for: work, love or a fresh start',
      'A 30-day plan to test-drive a city before you move',
    ],
    ctaText: 'Find where you thrive',
    badge: 'Most Popular',
    icon: '🌍',
    reportTier: 'relocation-only',
  },
  {
    id: 'relocation-birth-chart',
    title: 'Relocation + Birth Chart',
    subtitle: 'Know yourself, then know where to go',
    description: 'Both readings in one: why you are the way you are, then where in the world that works best for you.',
    hook: 'Both readings, for $20 instead of $30.',
    price: '$20',
    priceAmount: 2000,
    features: [
      'Your Sun, Moon and Rising, explained simply',
      'Your top 3 cities, or the ones you\'re already eyeing',
      'How your chart shifts when you relocate',
      'A 30-day plan to test-drive a city before you move',
      'Both readings for $20 instead of $30',
    ],
    ctaText: 'Get the whole picture',
    badge: 'Best Value',
    icon: '🪐',
    reportTier: 'combined',
  },
  {
    id: 'mini-course',
    title: 'Read Your Own Chart',
    subtitle: 'Read your own relocation lines',
    description: 'A short, self-paced guide to reading your own lines, so you can size up any city yourself.',
    price: '$5',
    priceAmount: 500,
    features: [
      'What each of your lines means',
      'How to size up any city on your own',
      'A simple checklist for comparing places',
      'Go at your own pace, and keep it forever',
    ],
    ctaText: 'Learn to read your own chart',
    icon: '📖',
  },
];
