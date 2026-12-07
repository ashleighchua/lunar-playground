/**
 * `fulfil render`: base.content.json (from `run`) + edits.ts (optional, small
 * per-order prose fixes) + content.ts (hand-written pages) -> final PDF.
 * Free and repeatable: no LLM calls.
 *
 * Generalised from the per-order render.ts scripts (bordj/kprato). Same
 * two-pass ToC and single CSS-paged print as src/lib/reportGeneration/render/pdf.ts
 * (whose helpers aren't exported); fonts and logo come from render/assets.ts. The ToC entries for injected pages are read
 * from their <h2 class="section-title"> headings, so content.ts never needs
 * a separate ToC list.
 */
import { existsSync, readFileSync, writeFileSync, unlinkSync } from 'fs';
import { execFileSync } from 'child_process';
import path from 'path';
import os from 'os';
import puppeteer, { type Browser } from 'puppeteer';
import { PDFDocument } from 'pdf-lib';
import { inlineReportAssets } from '../../src/lib/reportGeneration/render/assets';
import { renderReportHtml, buildTocEntries, type TocEntry, type ReportContent } from '../../src/lib/reportGeneration/render/template';
import { polishDeep } from '../../src/lib/narrative/houseStyle';
import { premiumCss, extraCss, handNote } from './kit';
import { presetFor, REPO_ROOT, type FulfilOrder } from './order';

/** What an order's content.ts may export. Every field except cityNotes/letterHtml is optional. */
export interface ContentModule {
  /** After the Introduction page. */
  letterHtml: string;
  /** Before "How your chart travels" (natal love blueprint / career compass). */
  blueprintHtml?: string;
  /** Before the first city (line atlas, love lines). */
  atlasHtml?: string;
  loveHtml?: string;
  /** Appended to the "Your cities on the map" page, e.g. a zoomed inset. Gets the planetary lines. */
  mapInsetHtml?: (lines: ReportContent['planetaryLines']) => string;
  /** City name (exactly as in order.json) -> inner HTML of the "My take" note. */
  cityNotes: Record<string, string>;
  /** Before the Summary (ranking, test-drive, affirmations, journal prompts). */
  rankingHtml?: string;
  /** Replaces the "Want to go deeper?" upsell box. */
  deeperReplacement?: string;
  css?: string;
  /**
   * Keep the template's "Your next 30 days" page. Off by default: premium
   * orders already carry hand-written test-drive pages (rankingHtml), and two
   * month plans in one report read as filler.
   */
  keepNextSteps?: boolean;
}

export function contentPaths(dir: string) {
  return {
    base: path.join(dir, 'base.content.json'),
    edited: path.join(dir, 'edited.content.json'),
    edits: path.join(dir, 'edits.ts'),
    content: path.join(dir, 'content.ts'),
  };
}

/** Applies edits.ts (if present) to base.content.json, sets the real client name, polishes, writes edited.content.json. */
export async function buildEditedContent(order: FulfilOrder, dir: string): Promise<ReportContent> {
  const p = contentPaths(dir);
  if (!existsSync(p.base)) throw new Error(`no base.content.json in ${dir}; run: fulfil run ${order.slug} --yes`);
  let c: ReportContent = JSON.parse(readFileSync(p.base, 'utf8'));
  const runName = c.client;
  c.client = order.client;
  if (runName && runName !== order.client) c.closingMessage = c.closingMessage.replace(new RegExp(`, ${runName}\\.$`), `, ${order.client}.`);
  if (existsSync(p.edits)) {
    const mod = await import(p.edits);
    const fn = (mod.default ?? mod) as (x: ReportContent, o: FulfilOrder) => ReportContent | void;
    c = fn(c, order) ?? c;
  }
  // Same deterministic polish narrate.ts runs, in case an edit reintroduced a dash or decimal miles.
  c = polishDeep(c);
  writeFileSync(p.edited, JSON.stringify(c, null, 2));
  return c;
}

const titlesIn = (html: string) => [...html.matchAll(/<h2 class="section-title">([^<]+)<\/h2>/g)].map((m) => m[1].trim());

function insertAfterMainContaining(html: string, marker: string, insert: string): string {
  const i = html.indexOf(marker);
  if (i === -1) throw new Error(`marker not found: ${marker}`);
  const end = html.indexOf('</main>', i) + '</main>'.length;
  return html.slice(0, end) + insert + html.slice(end);
}

function insertBefore(html: string, marker: string | RegExp, insert: string): string {
  const i = typeof marker === 'string' ? html.indexOf(marker) : html.search(marker);
  if (i === -1) throw new Error(`marker not found: ${marker}`);
  return html.slice(0, i) + insert + '\n' + html.slice(i);
}

export async function render(order: FulfilOrder, dir: string): Promise<{ pdf: string; pages: number; toc: TocEntry[]; missingToc: string[] }> {
  const content = await buildEditedContent(order, dir);
  const mod = (await import(contentPaths(dir).content)) as ContentModule;
  const preset = presetFor(order);
  // order.json keeps the old uppercase word list (["LOVE", "MAP"]); the Dusk garden
  // cover sets it in title case on one line with the last word in italic gold.
  const words = (order.coverTitle ?? preset.coverTitle).map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());
  const cover = words.length > 1 ? `${words.slice(0, -1).join(' ')} <i>${words[words.length - 1]}</i>` : words.join('');

  const buildHtml = (toc: TocEntry[]): string => {
    let html = renderReportHtml({ ...content, toc });
    html = html.replace('</head>', `${premiumCss}\n${extraCss}\n${mod.css ?? ''}\n</head>`);
    html = html.replace(/<h1 class="cover-title">[\s\S]*?<\/h1>/, `<h1 class="cover-title">${cover}</h1>`);
    html = insertAfterMainContaining(html, '<h2 class="section-title">Introduction</h2>', mod.letterHtml);
    if (mod.blueprintHtml) html = insertBefore(html, '<main class="page page-break bridge-section">', mod.blueprintHtml);
    if (mod.mapInsetHtml) {
      const at = html.indexOf('Your cities on the map</h2>');
      if (at === -1) throw new Error('map heading not found');
      const end = html.indexOf('</main>', at);
      html = html.slice(0, end) + mod.mapInsetHtml(content.planetaryLines) + html.slice(end);
    }
    html = insertBefore(html, '<section class="city-section', (mod.atlasHtml ?? '') + (mod.loveHtml ?? ''));
    for (const c of content.cities) {
      const note = mod.cityNotes[c.name];
      if (!note) throw new Error(`content.ts cityNotes has no entry for "${c.name}"`);
      const at = html.indexOf(`<h2 class="city-name">${c.name}, `);
      if (at === -1) throw new Error(`city heading not found: ${c.name}`);
      const end = html.indexOf('</section>', at);
      html = html.slice(0, end) + handNote(note) + html.slice(end);
    }
    if (mod.rankingHtml) html = insertBefore(html, /<main class="page page-break">\s*(?:<p class="eyebrow"[^>]*>[^<]*<\/p>\s*)?<h2 class="section-title">Summary<\/h2>/, mod.rankingHtml);
    if (!mod.keepNextSteps) {
      html = html.replace(/<main class="page page-break next-steps">[\s\S]*?<\/main>/, '');
    }
    if (mod.deeperReplacement) {
      const before = html;
      html = html.replace(/<div class="deeper-box">[\s\S]*?<\/p>\s*<\/div>/, mod.deeperReplacement);
      if (html === before) throw new Error('deeper-box not found in template');
    }
    return html;
  };

  // ToC: template entries plus every injected page's heading, at the spot it's injected.
  const tocEntries = (): TocEntry[] => {
    const out: TocEntry[] = [];
    const sub = (html?: string) => (html ? titlesIn(html).map((title) => ({ title, page: null, indent: true })) : []);
    for (const e of buildTocEntries(content)) {
      if (e.title === 'Your next 30 days' && !mod.keepNextSteps) continue;
      if (e.title === 'How your chart travels') out.push(...sub(mod.blueprintHtml));
      if (e.title === 'Summary' && mod.rankingHtml) {
        const [first, ...rest] = titlesIn(mod.rankingHtml);
        if (first) out.push({ title: first, page: null });
        out.push(...rest.map((title) => ({ title, page: null, indent: true })));
      }
      out.push(e);
      if (e.title === 'Introduction') out.push(...sub(mod.letterHtml));
      if (e.title === 'Your cities on the map') out.push(...sub((mod.atlasHtml ?? '') + (mod.loveHtml ?? '')));
    }
    return out;
  };

  const toPdf = async (html: string, browser: Browser): Promise<Uint8Array> => {
    const page = await browser.newPage();
    // Google Fonts (Caveat, the hand-note face) can be slow, hence the long timeout.
    await page.setContent(inlineReportAssets(html, REPO_ROOT), { waitUntil: 'load', timeout: 180000 });
    await page.evaluate('document.fonts.ready');
    // Page size, margins, header, page numbers and the full-bleed covers all come from the template's @page CSS.
    const pdf = await page.pdf({ printBackground: true, preferCSSPageSize: true });
    await page.close();
    return pdf;
  };

  const fillToc = (pdf: Uint8Array, toc: TocEntry[]): TocEntry[] => {
    const pages = pdfText(pdf).split('\f').map((t) => t.replace(/\s+/g, ' '));
    // The ToC can run to two pages: start at the Introduction's body text and only search forward.
    // Anchor on the Introduction's first sentence: the details labels are letter-spaced
    // eyebrows, which pdftotext splits into single letters ("L O C AT I O N S").
    let cursor = Math.max(0, pages.findIndex((t) => t.includes('Thank you for your request and welcome')));
    return toc.map((e) => {
      const rel = pages.slice(cursor).findIndex((t) => t.includes(e.title));
      if (rel === -1) return e;
      cursor += rel;
      return { ...e, page: cursor + 1 };
    });
  };

  const browser = await puppeteer.launch({ headless: true });
  try {
    const toc = tocEntries();
    const filled = fillToc(await toPdf(buildHtml(toc), browser), toc);
    const finalHtml = buildHtml(filled);
    const final = await toPdf(finalHtml, browser);
    const title = presetFor(order).label.startsWith('Love') ? 'Love Astrocartography Report' : 'Relocation Report';
    const pdfPath = path.join(dir, `${order.client} - ${title}.pdf`);
    writeFileSync(pdfPath, final);
    writeFileSync(path.join(dir, 'final.html'), finalHtml);
    writeFileSync(path.join(dir, 'final.txt'), pdfText(final));
    return { pdf: pdfPath, pages: (await PDFDocument.load(final)).getPageCount(), toc: filled, missingToc: filled.filter((e) => e.page == null).map((e) => e.title) };
  } finally {
    await browser.close();
  }
}

export function pdfText(pdf: Uint8Array): string {
  const tmp = path.join(os.tmpdir(), `fulfil-${process.pid}-${Date.now()}.pdf`);
  writeFileSync(tmp, pdf);
  try {
    return execFileSync('pdftotext', [tmp, '-'], { encoding: 'utf8' });
  } finally {
    unlinkSync(tmp);
  }
}
