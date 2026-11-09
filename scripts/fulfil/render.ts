/**
 * `fulfil render`: base.content.json (from `run`) + edits.ts (optional, small
 * per-order prose fixes) + content.ts (hand-written pages) -> final PDF.
 * Free and repeatable: no LLM calls.
 *
 * Generalised from the per-order render.ts scripts (bordj/kprato). Same
 * two-pass ToC + cover/promo merge as src/lib/reportGeneration/render/pdf.ts,
 * whose helpers aren't exported. The ToC entries for injected pages are read
 * from their <h2 class="section-title"> headings, so content.ts never needs
 * a separate ToC list.
 */
import { existsSync, readFileSync, writeFileSync, unlinkSync } from 'fs';
import { execFileSync } from 'child_process';
import path from 'path';
import os from 'os';
import puppeteer, { type Browser } from 'puppeteer';
import { PDFDocument } from 'pdf-lib';
import { renderReportHtml, buildTocEntries, type TocEntry, type ReportContent } from '../../src/lib/reportGeneration/render/template';
import { polishDeep } from '../../src/lib/narrative/houseStyle';
import { premiumCss, extraCss, handNote } from './kit';
import { presetFor, REPO_ROOT, type FulfilOrder } from './order';

/** What an order's content.ts may export. Every field except cityNotes/letterHtml is optional. */
export interface ContentModule {
  /** After the Introduction page. */
  letterHtml: string;
  /** Before "How Your Chart Travels" (natal love blueprint / career compass). */
  blueprintHtml?: string;
  /** Before the first city (line atlas, love lines). */
  atlasHtml?: string;
  loveHtml?: string;
  /** Appended to the "Your Cities on the Map" page, e.g. a zoomed inset. Gets the planetary lines. */
  mapInsetHtml?: (lines: ReportContent['planetaryLines']) => string;
  /** City name (exactly as in order.json) -> inner HTML of the "My take" note. */
  cityNotes: Record<string, string>;
  /** Before the Summary (ranking, test-drive, affirmations, journal prompts). */
  rankingHtml?: string;
  /** Replaces the "Want to go deeper?" upsell box. */
  deeperReplacement?: string;
  css?: string;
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
  const cover = (order.coverTitle ?? preset.coverTitle).join('<br>');

  const buildHtml = (toc: TocEntry[]): string => {
    let html = renderReportHtml({ ...content, toc });
    html = html.replace('</head>', `${premiumCss}\n${extraCss}\n${mod.css ?? ''}\n</head>`);
    html = html.replace(/<h1 class="cover-title">[\s\S]*?<\/h1>/, `<h1 class="cover-title">${cover}</h1>`);
    html = insertAfterMainContaining(html, '<h2 class="section-title">Introduction</h2>', mod.letterHtml);
    if (mod.blueprintHtml) html = insertBefore(html, '<main class="page page-break bridge-section">', mod.blueprintHtml);
    if (mod.mapInsetHtml) {
      const at = html.indexOf('Your Cities on the Map</h2>');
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
    if (mod.rankingHtml) html = insertBefore(html, /<main class="page page-break">\s*<h2 class="section-title">Summary<\/h2>/, mod.rankingHtml);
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
      if (e.title === 'How Your Chart Travels') out.push(...sub(mod.blueprintHtml));
      if (e.title === 'Summary' && mod.rankingHtml) {
        const [first, ...rest] = titlesIn(mod.rankingHtml);
        if (first) out.push({ title: first, page: null });
        out.push(...rest.map((title) => ({ title, page: null, indent: true })));
      }
      out.push(e);
      if (e.title === 'Introduction') out.push(...sub(mod.letterHtml));
      if (e.title === 'Your Cities on the Map') out.push(...sub((mod.atlasHtml ?? '') + (mod.loveHtml ?? '')));
    }
    return out;
  };

  const logo = `data:image/png;base64,${readFileSync(path.join(REPO_ROOT, 'public/Images/logo.png')).toString('base64')}`;
  const glyph = `data:font/woff2;base64,${readFileSync(path.join(REPO_ROOT, 'public/fonts/noto-sans-symbols.woff2')).toString('base64')}`;

  const toPdf = async (html: string, browser: Browser): Promise<Uint8Array> => {
    const page = await browser.newPage();
    // Same wait as pdf.ts, then document.fonts.ready below. Google Fonts (Caveat) can be slow, hence the long timeout.
    await page.setContent(html.replaceAll('LOGO_SRC', logo).replaceAll('GLYPH_FONT_SRC', glyph), { waitUntil: 'load', timeout: 180000 });
    await page.evaluate('document.fonts.ready');
    const zero = { top: '0mm', right: '0mm', bottom: '0mm', left: '0mm' };
    const coverPdf = await page.pdf({ format: 'A4', printBackground: true, margin: zero, displayHeaderFooter: false });
    const contentPdf = await page.pdf({
      format: 'A4', printBackground: true,
      margin: { top: '14mm', right: '16mm', bottom: '16mm', left: '16mm' },
      displayHeaderFooter: true, headerTemplate: '<span></span>',
      footerTemplate: `<div style="width:100%;text-align:center;font-family:Helvetica,sans-serif;font-size:8pt;color:#bbb;letter-spacing:1px;"><span class="pageNumber"></span></div>`,
    });
    await page.close();
    const coverDoc = await PDFDocument.load(coverPdf);
    const body = await PDFDocument.load(contentPdf);
    const out = await PDFDocument.create();
    const [c] = await out.copyPages(coverDoc, [0]);
    out.addPage(c);
    for (let i = 1; i < body.getPageCount() - 1; i++) {
      const [pg] = await out.copyPages(body, [i]);
      out.addPage(pg);
    }
    const [promo] = await out.copyPages(coverDoc, [coverDoc.getPageCount() - 1]);
    out.addPage(promo);
    return out.save();
  };

  const fillToc = (pdf: Uint8Array, toc: TocEntry[]): TocEntry[] => {
    const pages = pdfText(pdf).split('\f').map((t) => t.replace(/\s+/g, ' '));
    // The ToC can run to two pages: start at the Introduction's body text and only search forward.
    let cursor = Math.max(0, pages.findIndex((t) => t.includes('Locations Analyzed:')));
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
