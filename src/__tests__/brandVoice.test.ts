import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import path from 'path';
import { findAiTells } from '../lib/narrative/houseStyle';

/**
 * Brand voice guard for the copy people read before and after they buy: the
 * marketing pages, the product cards, the emails and the report's fixed
 * text. It uses the same AI-tell list the report narrator and `fulfil qa`
 * use (src/lib/narrative/houseStyle.ts), so the site, the automated reports
 * and the Fiverr reports keep one standard.
 *
 * Not covered yet: the free tools' interpretation data (src/lib/*.ts) and the
 * blog posts. Add a file here once it's been through a voice pass.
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
