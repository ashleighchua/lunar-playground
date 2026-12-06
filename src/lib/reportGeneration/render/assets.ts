/**
 * Inlines the report's logo and fonts into rendered HTML as data URIs.
 *
 * Headless Chromium on Vercel has no system fonts to fall back on, and a
 * network fetch mid-render (the old Google Fonts @import) is a fragile thing
 * to depend on in a paid pipeline, so every face the report uses ships in
 * public/fonts and is embedded here. Shared by render/pdf.ts and
 * scripts/fulfil/render.ts so the two can't drift apart.
 *
 * Tokens replaced (see template.ts's CSS):
 *   LOGO_SRC              public/Images/logo.png
 *   GLYPH_FONT_SRC        public/fonts/noto-sans-symbols.woff2
 *   / *REPORT_FONT_FACES* / (without the spaces) the Fraunces, Figtree and
 *                         Noto Sans Symbols 2 @font-face rules
 *
 * `Playfair Display` and `Inter` are registered as aliases of Fraunces and
 * Figtree on purpose: the fulfil kit's hand-written pages (scripts/fulfil/
 * kit.ts) still name those families, and aliasing them moves those pages to
 * the Dusk garden type without touching each order's content.
 */
import { readFileSync } from 'fs';
import path from 'path';

export const REPORT_FONT_FACES_TOKEN = '/*REPORT_FONT_FACES*/';

const FRAUNCES = [300, 400, 500].flatMap((w) => (['normal', 'italic'] as const).map((s) => ({ w, s })));
const FIGTREE = [
  { w: 400, s: 'normal' },
  { w: 500, s: 'normal' },
  { w: 600, s: 'normal' },
  { w: 700, s: 'normal' },
  { w: 400, s: 'italic' },
] as const;

function dataUri(root: string, rel: string, mime: string): string {
  return `data:${mime};base64,${readFileSync(path.join(root, rel)).toString('base64')}`;
}

function face(family: string, src: string, weight: number, style: string): string {
  return `@font-face{font-family:'${family}';src:url(${src}) format('woff2');font-weight:${weight};font-style:${style};font-display:block}`;
}

function fontFaceCss(root: string): string {
  const out: string[] = [];
  for (const { w, s } of FRAUNCES) {
    const src = dataUri(root, `public/fonts/report/fraunces-latin-${w}-${s}.woff2`, 'font/woff2');
    out.push(face('Fraunces', src, w, s), face('Playfair Display', src, w, s));
  }
  for (const { w, s } of FIGTREE) {
    const src = dataUri(root, `public/fonts/report/figtree-latin-${w}-${s}.woff2`, 'font/woff2');
    out.push(face('Figtree', src, w, s), face('Inter', src, w, s));
  }
  // Dingbats (✦ ✧) live in Symbols 2, not the Miscellaneous Symbols font below.
  out.push(face('Noto Sans Symbols 2', dataUri(root, 'public/fonts/report/noto-sans-symbols-2-symbols-400-normal.woff2', 'font/woff2'), 400, 'normal'));
  return out.join('\n');
}

/** `root` is the repo root: process.cwd() in the app, REPO_ROOT in scripts. */
export function inlineReportAssets(html: string, root: string = process.cwd()): string {
  return html
    .replace(REPORT_FONT_FACES_TOKEN, fontFaceCss(root))
    .replaceAll('LOGO_SRC', dataUri(root, 'public/Images/logo.png', 'image/png'))
    .replaceAll('GLYPH_FONT_SRC', dataUri(root, 'public/fonts/noto-sans-symbols.woff2', 'font/woff2'));
}
