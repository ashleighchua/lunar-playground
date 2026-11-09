/**
 * `fulfil analyze`: everything that used to be hand-copied analyze.ts / lines.ts /
 * compare.ts / atlas.ts scripts per order. Free (no LLM). Writes analysis.json,
 * which content.ts can import for the line atlas, and prints a human summary.
 *
 * What it answers before any money is spent:
 *  - is the chart right (timezone/DST, sign-edge planets that depend on birth time)?
 *  - which cities does this gig's promise actually support (ranked by focus lines)?
 *  - for each chosen city: lines in range with strength band, relocated rising sign,
 *    and which whole-sign house each planet lands in. Houses matter: Edmonton's
 *    "heavy" feeling for kprato was Saturn moving into the 1st, invisible in lines alone.
 */
import { writeFileSync } from 'fs';
import path from 'path';
import { buildFactsForOrder, type OrderFacts } from '../../src/lib/reportGeneration/buildFacts';
import { distanceToLine, MILES_PER_DEGREE } from '../../src/lib/astrocartography/cityScorer';
import { tierForMiles } from '../../src/lib/reportGeneration/tiers';
import worldCities from '../../src/data/cities.json';
import { presetFor, reportCities, type FulfilOrder, type Place } from './order';

export const SIGNS = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];
const PLANET_KEYS = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];

export interface CityAnalysis {
  name: string; country: string; lat: number; lon: number;
  rising: string;
  /** Whole-sign house per planet in this city. */
  houses: Record<string, number>;
  lines: { planet: string; angle: string; miles: number; band: string }[];
}

export interface Analysis {
  client: string;
  timezone: string;
  chart: { planet: string; sign: string; degree: number; house: number; retrograde: boolean }[];
  rising: { sign: string; degree: number };
  /** Planets within 1° of a sign edge: their sign (or house) can flip with a small birth-time error. Moon moves ~0.5°/hour, angles ~1° per 4 minutes. */
  edgeWarnings: string[];
  cities: CityAnalysis[];
  /** Nearest places to every line (40 lines), for the "Every Line You Have" atlas. */
  atlas: { line: string; nearest: { name: string; miles: number }[] }[];
  /** Places ranked by this gig's focus lines. */
  suggestions: { name: string; country: string; score: number; why: string }[];
}

export function band(miles: number): string {
  const t = tierForMiles(miles);
  return t === 'exact' ? 'close to exact' : t === 'primary' ? 'strong' : t === 'notable' ? 'softer' : t === 'soft' ? 'faint' : 'out of range';
}

function signIndexOf(name: string): number {
  return SIGNS.indexOf(name);
}

export async function factsFor(order: FulfilOrder, cities: Place[]): Promise<OrderFacts> {
  return buildFactsForOrder({
    client: order.client,
    reportTier: 'combined',
    birth: order.birth,
    themes: order.themes,
    destinationCities: cities.length ? cities : [{ name: 'Birthplace', country: '', lat: order.birth.lat, lon: order.birth.lon }],
  });
}

export async function analyze(order: FulfilOrder, dir: string): Promise<Analysis> {
  const chosen = reportCities(order);
  const facts = await factsFor(order, chosen);
  const ch = facts.chart as unknown as Record<string, { name: string; sign: string; degree: number; house: number; retrograde?: boolean }> & { rising: { sign: string; degree: number } };

  const chart = PLANET_KEYS.map((k) => ({ planet: ch[k].name, sign: ch[k].sign, degree: ch[k].degree, house: ch[k].house, retrograde: !!ch[k].retrograde }));
  const edgeWarnings = chart
    .filter((p) => p.degree >= 29 || p.degree < 1)
    .map((p) => `${p.planet} at ${p.sign} ${p.degree}°: on a sign edge${p.planet === 'Moon' ? ' (the Moon moves about half a degree an hour, so check the birth time)' : ''}`);
  if (ch.rising.degree >= 28 || ch.rising.degree < 2) edgeWarnings.push(`Rising sign at ${ch.rising.sign} ${ch.rising.degree}°: a few minutes of birth-time error changes the rising sign and every whole-sign house`);

  const natalSign: Record<string, number> = Object.fromEntries(chart.map((p) => [p.planet, signIndexOf(p.sign)]));
  const cities: CityAnalysis[] = facts.cities.map((c) => {
    const asc = c.relocatedChart?.houses.ascendantSign ?? 0;
    return {
      name: c.name, country: c.country, lat: c.lat, lon: c.lon,
      rising: SIGNS[asc],
      houses: Object.fromEntries(Object.entries(natalSign).map(([pl, s]) => [pl, ((s - asc + 12) % 12) + 1])),
      lines: c.lineActivations.map((a) => ({ planet: a.planet, angle: a.angle, miles: Math.round(a.distance), band: band(a.distance) })),
    };
  });

  const lines = facts.allLines ?? [];
  const pool: Place[] = [
    ...(worldCities as { name: string; country: string; lat: number; lng?: number; lon?: number }[]).map((c) => ({ name: c.name, country: c.country, lat: c.lat, lon: (c.lng ?? c.lon)! })),
    ...(order.candidates ?? []),
    ...chosen,
  ];
  const seen = new Set<string>();
  const places = pool.filter((p) => !seen.has(`${p.name}|${p.country}`) && seen.add(`${p.name}|${p.country}`));
  const dist = (p: Place, l: (typeof lines)[number]) => distanceToLine(p.lat, p.lon, l) * MILES_PER_DEGREE;

  const atlas = lines.map((l) => ({
    line: `${l.planet} ${l.angle}`,
    nearest: places.map((p) => ({ name: p.name, miles: Math.round(dist(p, l)) })).sort((a, b) => a.miles - b.miles).slice(0, 6),
  }));

  // Score = sum of focus weight × closeness (1 at 0 mi, 0 at 300 mi). Only lines a reader would feel count.
  const preset = presetFor(order);
  const suggestions = places
    .map((p) => {
      let score = 0;
      const why: string[] = [];
      for (const l of lines) {
        // A line can match several focus rules (Venus, and Venus MC for career); count it once, at its best weight.
        const weight = Math.max(0, ...preset.focus.filter((f) => f.planet === l.planet && (!f.angle || f.angle === l.angle)).map((f) => f.weight));
        if (!weight) continue;
        const d = dist(p, l);
        if (d > 300) continue;
        score += weight * (1 - d / 300);
        why.push(`${l.planet} ${l.angle} ${Math.round(d)}`);
      }
      return { name: p.name, country: p.country, score: Math.round(score * 100) / 100, why: why.join(', ') };
    })
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 25);

  const result: Analysis = { client: order.client, timezone: facts.timezone, chart, rising: ch.rising, edgeWarnings, cities, atlas, suggestions };
  writeFileSync(path.join(dir, 'analysis.json'), JSON.stringify(result, null, 2));
  return result;
}

export function printAnalysis(a: Analysis, order: FulfilOrder): void {
  const out: string[] = [];
  out.push(`${order.client}: born ${order.birth.date} ${order.birth.time} ${order.birth.placeLabel} (timezone ${a.timezone})`);
  out.push(`Rising ${a.rising.sign} ${a.rising.degree}°`);
  for (const p of a.chart) out.push(`  ${p.planet.padEnd(8)} ${p.sign} ${p.degree}°  house ${p.house}${p.retrograde ? '  R' : ''}`);
  if (a.edgeWarnings.length) out.push('', 'Birth-time sensitivity:', ...a.edgeWarnings.map((w) => `  ! ${w}`));
  out.push('', 'Report cities (lines within 600 mi; rising; whole-sign houses):');
  for (const c of a.cities) {
    out.push(`  ${c.name}, ${c.country}: ${c.rising} rising`);
    out.push(`    lines: ${c.lines.map((l) => `${l.planet} ${l.angle} ${l.miles} (${l.band})`).join(' · ') || 'none in range'}`);
    out.push(`    houses: ${Object.entries(c.houses).map(([p, h]) => `${p} ${h}`).join(', ')}`);
  }
  out.push('', `Best places for this gig's focus (top 15; check they're realistic for the client):`);
  for (const s of a.suggestions.slice(0, 15)) out.push(`  ${s.score.toFixed(2).padStart(5)}  ${s.name}, ${s.country}: ${s.why}`);
  out.push('', 'Full line atlas is in analysis.json (atlas[]).');
  console.log(out.join('\n'));
}
