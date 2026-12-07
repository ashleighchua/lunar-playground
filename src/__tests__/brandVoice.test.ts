import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'fs';
import path from 'path';
import { findAiTells } from '../lib/narrative/houseStyle';

/**
 * Brand voice guard for the copy people read before and after they buy: the
 * marketing pages, the product cards, the emails and the report's fixed
 * text. It uses the same AI-tell list the report narrator and `fulfil qa`
 * use (src/lib/narrative/houseStyle.ts), so the site, the automated reports
 * and the Fiverr reports keep one standard.
 *
 * Also covers the free tools (pages, the interactive birth report and their
 * interpretation text) and the blog. Short, natural contrasts ("feelings,
 * not just ideas") pass; the scaffolds the list targets don't.
 */
const FILES = [
  'src/data/products.ts',
  'src/app/page.tsx',
  'src/app/about/page.tsx',
  'src/app/shop/page.tsx',
  'src/app/faq/page.tsx',
  'src/app/faq/layout.tsx',
  'src/app/tools/page.tsx',
  'src/app/blog/page.tsx',
  'src/components/HomeHero.tsx',
  'src/components/SoundFamiliar.tsx',
  'src/components/ui/HomeEmailCapture.tsx',
  'src/components/site/CatGuide.tsx',
  'src/lib/reportGeneration/deliver.ts',
  'src/app/api/subscribe/route.ts',
  'src/lib/reportGeneration/render/template.ts',
  'src/lib/reportGeneration/render/natalTemplate.ts',
  // free tools: pages, interactive birth report, and their interpretation text
  ...['your-chart', 'birth-report', 'astrocartography', 'compatibility', 'bazi', 'chinese-zodiac', 'numerology', 'human-design', 'today', 'transit', 'reviews', 'order-success', 'order-intake', 'privacy', 'terms'].map((p) => `src/app/${p}/page.tsx`),
  ...readdirSync(path.join(process.cwd(), 'src/components/birth-report/sections')).map((f) => `src/components/birth-report/sections/${f}`),
  'src/components/birth-report/SectionPicker.tsx',
  'src/components/birth-report/SectionView.tsx',
  'src/components/birth-report/SummaryScreen.tsx',
  ...readdirSync(path.join(process.cwd(), 'src/lib/data')).filter((f) => f.endsWith('.ts')).map((f) => `src/lib/data/${f}`),
  ...['moon', 'ephemeris', 'chartInterpretations', 'coreDrives', 'decisionMaking', 'emotionalPattern', 'executiveSummary', 'keyInsights', 'operatingSystem', 'practicalTakeaways', 'reflectionQuestions', 'relationshipBlueprint', 'restRecharge', 'sectionConfig', 'shadowGrowth', 'transitContent', 'workStyle', 'humanDesign'].map((f) => `src/lib/${f}.ts`),
  'src/content/blog.ts',
];

/** Ashleigh's own lines that a generic rule would flag. Kept on purpose. */
const KEEP = ['Astrology isn’t about prediction. It’s about remembering who we are.'];

function copyOf(file: string): string {
  const src = readFileSync(path.join(process.cwd(), file), 'utf8');
  let text = src
    .replace(/\/\*[\s\S]*?\*\//g, ' ') // block and JSDoc comments
    .replace(/(^|[^:])\/\/.*$/gm, '$1') // line comments (not URLs)
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, ' '); // JSX comments
  for (const k of KEEP) text = text.split(k).join(' ');
  // template.ts parses assemble.ts's "VENUS ON DESCENDANT — LABEL" headers; that dash is data, not copy.
  text = text.split("header.indexOf(' — ')").join(' ');
  return text;
}

describe('brand voice in site and report copy', () => {
  for (const file of FILES) {
    it(`${file} has no AI tells or em dashes`, () => {
      const text = copyOf(file);
      const tells = findAiTells(text).map((v) => `${v.reason}: "${v.text}"`);
      // En dashes in number ranges ("1–2 days") are fine; em dashes in copy are not.
      const dashes = (text.match(/[^\n]{0,30}—[^\n]{0,30}/g) ?? []).map((m) => `em dash: "${m.trim()}"`);
      expect([...tells, ...dashes]).toEqual([]);
    });
  }
});
