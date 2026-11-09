/**
 * order.json: the one file a Fiverr order is described by. Everything else in
 * an order folder (analysis, base/edited content, PDF) is derived from it plus
 * the hand-written content.ts, so re-running any step is free except `run`.
 *
 * Order folders live in scripts/relocation-report/output/<slug>/ (gitignored,
 * because they hold client birth data).
 */
import { existsSync, readFileSync } from 'fs';
import path from 'path';
import type { RelocationMotivation } from '../../src/lib/reportGeneration/orderInput';
import type { ThemeName } from '../../src/lib/astrocartography/themes';

export const REPO_ROOT = path.resolve(__dirname, '../..');
export const ORDERS_DIR = path.join(REPO_ROOT, 'scripts/relocation-report/output');

export interface Place { name: string; country: string; lat: number; lon: number }

export type GigId = 'love-astro' | 'relocation';

export interface FulfilOrder {
  slug: string;
  /** Fiverr display name, exactly as it should appear on the cover. */
  client: string;
  gig: GigId;
  /** USD price of the gig package bought; picks the preset tier. */
  price: number;
  birth: { date: string; time: string; lat: number; lon: number; placeLabel: string };
  themes: ThemeName[];
  /**
   * Tone only. Use 'relationship' ONLY if the client says they're moving for a partner: its
   * label reads "to be with, or closer to, someone" and the narrator builds on it.
   * 'career' means a specific job; for "I want a better career somewhere", use 'fresh-start'/'exploring'.
   */
  motivations: RelocationMotivation[];
  /** Where they live now, if they mentioned it. Always worth including as a city: clients want to know why it feels the way it does. */
  currentCity?: Place;
  /** Cities that get full report sections. */
  cities: Place[];
  /** Extra places for `analyze` to scan beyond src/data/cities.json (which has ~240 big cities only). */
  candidates?: Place[];
  /** Optional cover title override, e.g. ["LOVE", "MAP"]. Default comes from the preset. */
  coverTitle?: string[];
  /** Pasted Fiverr intake, kept so the letter can answer every point. */
  intake?: string;
}

export interface GigPreset {
  label: string;
  /** Lines `analyze` ranks candidate cities by. Weight 1 = core promise of the gig. */
  focus: { planet: string; angle?: string; weight: number }[];
  defaultThemes: ThemeName[];
  maxCities: number;
  /** content.ts exports `fulfil qa` requires before a report can ship. */
  requiredExports: string[];
  coverTitle: string[];
}

const LOVE_FOCUS = [
  { planet: 'Venus', weight: 1 }, { planet: 'Moon', angle: 'DC', weight: 1 }, { planet: 'Moon', weight: 0.7 },
  { planet: 'Mars', angle: 'DC', weight: 0.6 }, { planet: 'Jupiter', angle: 'DC', weight: 0.6 }, { planet: 'Sun', angle: 'DC', weight: 0.5 },
];
const CAREER_FOCUS = [
  { planet: 'Sun', angle: 'MC', weight: 1 }, { planet: 'Jupiter', angle: 'MC', weight: 1 }, { planet: 'Venus', angle: 'MC', weight: 0.7 },
  { planet: 'Mercury', angle: 'MC', weight: 0.6 }, { planet: 'Mars', angle: 'MC', weight: 0.5 }, { planet: 'Jupiter', angle: 'AC', weight: 0.5 },
];

/**
 * Gig presets. Prices map to what each package has included in delivered orders so far
 * (see project memory: $30 love = bordj/kprato folders, $55 = coimbra, $105 = client-2026-10).
 */
export function presetFor(order: Pick<FulfilOrder, 'gig' | 'price' | 'themes'>): GigPreset {
  const careerToo = order.themes.includes('career');
  if (order.gig === 'love-astro') {
    return {
      label: `Love astrocartography ($${order.price})`,
      focus: careerToo ? [...LOVE_FOCUS, ...CAREER_FOCUS.map((f) => ({ ...f, weight: f.weight * 0.7 }))] : LOVE_FOCUS,
      defaultThemes: ['love'],
      maxCities: 7,
      // The gig listing promises love lines explained, romantic energy per place, a map, and affirmations/journal prompts.
      requiredExports: ['letterHtml', 'blueprintHtml', 'atlasHtml', 'loveHtml', 'cityNotes', 'rankingHtml'],
      coverTitle: ['RELOCATION', 'REPORT'],
    };
  }
  const premium = order.price >= 105;
  return {
    label: `Relocation report ($${order.price})`,
    focus: [...CAREER_FOCUS, ...LOVE_FOCUS.map((f) => ({ ...f, weight: f.weight * 0.8 }))],
    defaultThemes: ['career', 'love'],
    maxCities: order.price >= 55 ? 7 : 6,
    requiredExports: premium || order.price >= 55 ? ['letterHtml', 'atlasHtml', 'cityNotes', 'rankingHtml'] : ['letterHtml', 'cityNotes', 'rankingHtml'],
    coverTitle: ['RELOCATION', 'REPORT'],
  };
}

export function orderDir(slugOrPath: string): string {
  return existsSync(path.join(slugOrPath, 'order.json')) ? path.resolve(slugOrPath) : path.join(ORDERS_DIR, slugOrPath);
}

export function loadOrder(dir: string): FulfilOrder {
  const file = path.join(dir, 'order.json');
  if (!existsSync(file)) throw new Error(`no order.json in ${dir}; run: fulfil init <slug>`);
  const o = JSON.parse(readFileSync(file, 'utf8')) as FulfilOrder;
  const problems: string[] = [];
  if (!o.client || /^client$/i.test(o.client)) problems.push('client: set the Fiverr display name');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(o.birth?.date ?? '')) problems.push('birth.date must be YYYY-MM-DD');
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(o.birth?.time ?? '')) problems.push('birth.time must be 24h HH:MM (a "14:56 pm" intake is 14:56)');
  if (typeof o.birth?.lat !== 'number' || typeof o.birth?.lon !== 'number') problems.push('birth.lat/lon must be numbers (real birthplace: timezone is derived from it)');
  const preset = presetFor(o);
  const n = reportCities(o).length;
  if (n > preset.maxCities) problems.push(`${n} report cities (incl. currentCity); this package covers ${preset.maxCities}`);
  if (problems.length) throw new Error(`order.json problems:\n- ${problems.join('\n- ')}`);
  return o;
}

/** Cities that get report sections, with the current city appended if it isn't already listed. */
export function reportCities(o: FulfilOrder): Place[] {
  const list = [...(o.cities ?? [])];
  if (o.currentCity && !list.some((c) => c.name === o.currentCity!.name)) list.push(o.currentCity);
  return list;
}
