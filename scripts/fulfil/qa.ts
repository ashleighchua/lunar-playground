/**
 * `fulfil qa`: the pre-delivery gate. FAIL items block delivery; CHECK items
 * need a human glance (nicknames, leftover style warnings). Every check here
 * is something that reached, or nearly reached, a paid Fiverr PDF:
 * placeholder "Client" on the closing line, "Swiss Ephemeris", "172.6 miles",
 * a literal —, a stray </p>, faint lines sold as strong, the Salem, OR
 * nickname belonging to Salem, MA, and hand-typed distances that didn't match
 * the engine.
 */
import { existsSync, readFileSync } from 'fs';
import path from 'path';
import type { ReportContent } from '../../src/lib/reportGeneration/render/template';
import { findStyleViolations, findAiTells } from '../../src/lib/narrative/houseStyle';
import type { Analysis } from './analyze';
import { audit } from './audit';
import { contentPaths } from './render';
import { presetFor, reportCities, type FulfilOrder } from './order';

const PLANETS = 'Sun|Moon|Mercury|Venus|Mars|Jupiter|Saturn|Uranus|Neptune|Pluto';

export interface QaReport { fail: string[]; check: string[]; ok: string[] }

/** Strings in the content JSON that are prose (not headers, svg, or markup). */
function proseStrings(o: unknown, key = '', out: { key: string; text: string }[] = []): { key: string; text: string }[] {
  if (typeof o === 'string') {
    if (!['header', 'svg', 'mapSvg', 'chartSvg'].includes(key) && !o.trimStart().startsWith('<')) out.push({ key, text: o });
  } else if (Array.isArray(o)) o.forEach((x) => proseStrings(x, key, out));
  else if (o && typeof o === 'object') Object.entries(o).forEach(([k, v]) => proseStrings(v, k, out));
  return out;
}

export async function qa(order: FulfilOrder, dir: string): Promise<QaReport> {
  const fail: string[] = [], check: string[] = [], ok: string[] = [];
  const p = contentPaths(dir);
  const analysisPath = path.join(dir, 'analysis.json');
  if (!existsSync(analysisPath)) return { fail: ['no analysis.json: run analyze first'], check, ok };
  const analysis: Analysis = JSON.parse(readFileSync(analysisPath, 'utf8'));

  // 1. Independent audit of chart + every city distance.
  const a = audit(order, analysis, reportCities(order));
  if (a.failures.length) fail.push(...a.failures.map((f) => `audit: ${f}`));
  else ok.push(`audit: ${a.lines[a.lines.length - 1]}`);

  // 2. Hand-written pages.
  if (!existsSync(p.content)) fail.push('content.ts missing');
  else {
    const src = readFileSync(p.content, 'utf8');
    if (/\bTODO\b/.test(src)) fail.push(`content.ts still has ${src.match(/\bTODO\b/g)!.length} TODO marker(s)`);
    const pageSrc = src.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
    if (/[—–]/.test(pageSrc)) fail.push('content.ts uses em/en dashes in page text');
    // Same AI-tell list as the narrator and the site copy test, so hand-written pages meet the same standard.
    for (const v of findAiTells(pageSrc.replace(/<[^>]+>/g, ' '))) check.push(`content.ts ${v.reason}: "${v.text}"`);
    const mod = await import(p.content);
    for (const name of presetFor(order).requiredExports) if (!mod[name]) fail.push(`content.ts is missing export ${name} (${presetFor(order).label} promises it)`);
    for (const c of reportCities(order)) if (!mod.cityNotes?.[c.name]) fail.push(`content.ts cityNotes has no note for ${c.name}`);

    // Hand-typed "Venus DC 27" claims must match the engine (any report city or atlas place, ±2 mi).
    const allowed = new Map<string, number[]>();
    const add = (k: string, m: number) => allowed.set(k, [...(allowed.get(k) ?? []), m]);
    analysis.cities.forEach((c) => c.lines.forEach((l) => add(`${l.planet} ${l.angle}`, l.miles)));
    analysis.atlas.forEach((l) => l.nearest.forEach((n) => add(l.line, n.miles)));
    const page = src.replace(/<[^>]+>/g, ' ');
    let claims = 0;
    for (const m of page.matchAll(new RegExp(`\\b(${PLANETS}) (AC|DC|MC|IC)\\s+(\\d+)\\b`, 'g'))) {
      claims++;
      const vals = allowed.get(`${m[1]} ${m[2]}`) ?? [];
      if (!vals.some((v) => Math.abs(v - Number(m[3])) <= 2)) fail.push(`content.ts claims "${m[0]}" mi; engine has ${m[1]} ${m[2]} at ${vals.slice(0, 6).join(', ') || 'no listed place'}`);
    }
    ok.push(`content.ts: ${claims} "planet angle miles" claims checked against the engine`);
  }

  // 3. Generated prose after edits.
  if (!existsSync(p.edited)) fail.push('no edited.content.json: run render first');
  else {
    const c: ReportContent = JSON.parse(readFileSync(p.edited, 'utf8'));
    if (!c.client || /^client$/i.test(c.client) || /, Client\.$/.test(c.closingMessage)) fail.push('placeholder client name still in content');
    const strings = proseStrings(c);
    for (const s of strings) {
      if (/[—–]|\\u2014/.test(s.text)) fail.push(`dash in ${s.key}: "${s.text.slice(0, 70)}..."`);
      if (/\b\d+\.\d+\s*(miles?|mi)\b/.test(s.text)) fail.push(`decimal miles in ${s.key}`);
      if (/<\/?[a-z]+>/i.test(s.text)) fail.push(`markup in ${s.key}: "${s.text.slice(0, 60)}"`);
    }
    for (const city of c.cities) {
      const lines = analysis.cities.find((x) => x.name === city.name)?.lines ?? [];
      const closest = lines.length ? Math.min(...lines.map((l) => l.miles)) : undefined;
      const text = [city.intro, ...(city.combinedEnergy ?? []), city.bottomLine, city.forRomance, city.forCareer].filter(Boolean).join('\n');
      const lineMilesByPlanet: Record<string, number> = {};
      for (const l of lines) lineMilesByPlanet[l.planet] = Math.min(lineMilesByPlanet[l.planet] ?? Infinity, l.miles);
      for (const v of findStyleViolations(text, { clientName: order.client, closestOrbMiles: closest, lineMilesByPlanet })) fail.push(`${city.name}: ${v.reason} ("${v.text}")`);
      if (city.nickname) check.push(`nickname "${city.nickname}" really belongs to ${city.name}, ${city.country}?`);
      // Faint lines are where overselling happened even in mixed cities; show them for a glance.
      const faint = lines.filter((l) => l.miles > 300).map((l) => `${l.planet} ${l.angle} ${l.miles}`);
      if (faint.length) check.push(`${city.name}: faint lines ${faint.join(', ')} should read as background only`);
    }
  }

  // 4. Style warnings the narrator couldn't fix in its retries.
  const prosePath = path.join(dir, 'prose.json');
  if (existsSync(prosePath)) {
    const warnings: string[] = JSON.parse(readFileSync(prosePath, 'utf8')).styleWarnings ?? [];
    warnings.forEach((w) => check.push(`narrator style warning (fixed in edits.ts?): ${w}`));
  }

  // 5. Final PDF text.
  const txt = path.join(dir, 'final.txt');
  if (!existsSync(txt)) fail.push('no final.txt: run render');
  else {
    const t = readFileSync(txt, 'utf8');
    if (/Swiss Ephemeris/i.test(t)) fail.push('PDF says "Swiss Ephemeris" (the engine is astronomy-engine)');
    if (!t.includes(order.client)) fail.push(`PDF never shows the client name "${order.client}"`);
    if (/\\u2014|<\/p>/.test(t)) fail.push('PDF contains a literal \\u2014 or </p>');
    const dashes = (t.match(/—/g) ?? []).length;
    check.push(`${dashes} em dashes in the PDF text; expected only in template headers ("VENUS ON DESCENDANT — ...", "PART ONE — ...")`);
  }

  return { fail, check, ok };
}
