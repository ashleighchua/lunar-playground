/**
 * House voice for every generated sentence, in three layers:
 *
 *  1. HOUSE_STYLE_RULES — appended to every narration system prompt.
 *  2. polishProse() — a deterministic, meaning-preserving cleanup run over
 *     every generated string (narrate.ts). It only touches punctuation,
 *     stray markup and the precision of mile figures, so it can never add or
 *     change a placement claim and needs no re-check against grounding.
 *  3. findStyleViolations() — catches the problems a cleanup can't fix
 *     (overselling a faint line, inventing the client's plans, opening with
 *     their name). Generators feed these back into a retry, like grounding
 *     violations, but unlike grounding they never hold an order: a reading
 *     that's slightly over-warm is not "wrong", and holding every order for a
 *     tone slip would cost more than it saves. Whatever survives the retries
 *     is visible to the Fiverr `fulfil qa` step.
 *
 * Every rule here exists because a delivered Fiverr report needed it fixed by
 * hand (2026-09..11): em dashes and "172.6 miles" made prose read as AI;
 * 350-600 mile lines were sold as "real support"; the narrator turned the
 * 'relationship' motivation into "moving to be near someone you love" for a
 * client moving for family; every natal paragraph opened with the client's
 * name; a literal "—" escape and a stray </p> reached a PDF.
 */

import { tierForMiles, type OrbTier } from '../reportGeneration/tiers';

export const HOUSE_STYLE_RULES = `
HOUSE STYLE (the reading is sold as written by a person; these keep it sounding like one):
- Never use em dashes or en dashes. Use a comma, a colon, brackets, or a new sentence instead.
- Give distances in whole miles ("about 27 miles"), never decimals.
- Don't start a paragraph with the client's name, and don't use their name more than once. Speak to them as "you".
- Match how strongly you describe a line to its distance: up to 30 miles is close to exact; up to 150 is strong; 150-300 is noticeable but softer; beyond 300 is faint background. Never call a line beyond 150 miles "strong", "powerful", "exact", "right on" or "real support", and never present a line beyond 300 miles as a reason to choose a place.
- Never say or imply what the client is planning, weighing or moving for (a job, a partner, a career move) unless the prompt states it as a fact. Their reasons shape tone only.
- Plain text only: no HTML, no markdown, no escape sequences.
- Sound like Ashleigh talking to a friend: plain words, short sentences, say the thing directly. No warm-up openers ("Here's the thing", "It's worth noting"), no summing up what you just said.
- Don't build sentences on a contrast ("not just X, but Y", "it isn't about X, it's about Y", "X isn't Y, it's Z", "less X, more Y", "rewards grace, not pushiness"). State the point itself.
- Don't use these words: delve, tapestry, unlock, journey, navigate, embrace, resonate, cosmic, truly, deeply, quietly. They read as machine-written.
- Avoid lists of three ("warmth, depth, and connection"). One or two specific things beat three vague ones.
- Use "rather than" at most once in a piece.
- Talk about life areas in everyday words. Mention a house number at most once in a piece, always with what it means ("your 3rd house, the part of your chart about how you talk and think"), and never list house numbers together ("the 2nd, 3rd and 11th").
- Match certainty to the line. Close and strong lines get plain statements ("you'll notice"), not "you may likely tend to". At most two hedge words (may, might, likely, tend to, could, perhaps) in a piece.`;

/**
 * Phrases that make prose read as machine-written (from the deslop catalogue,
 * trimmed to the ones the narrator and the site actually produced). One list
 * for every surface: the narration checker below, `fulfil qa` for hand-written
 * Fiverr pages, and src/__tests__/brandVoice.test.ts for site copy, so the
 * site, the automated reports and the Fiverr reports keep one standard.
 * "blueprint" and "transform" are left off on purpose: "Relationship
 * Blueprint" is a section name and transformation is Pluto's real meaning.
 */
export const AI_TELLS: { pattern: RegExp; reason: string }[] = [
  { pattern: /\b(delv(e|es|ing)|tapestry|unlock(s|ed|ing)?|journey(s)?|navigat(e|es|ing)|embrac(e|es|ing)|resonat(e|es|ing)|cosmic)\b/i, reason: 'uses AI-sounding vocabulary' },
  { pattern: /\b(truly|deeply|quietly)\b/i, reason: 'leans on a filler adverb' },
  { pattern: /\b(here[’']?s the thing|let that sink in|it[’']?s worth noting|in conclusion)\b/i, reason: 'uses a filler phrase' },
  { pattern: /\bnot (just|only|merely) [^.!?]{1,70}?\bbut\b/i, reason: 'builds the sentence on a "not just X but Y" contrast' },
  { pattern: /\b(isn[’']?t|is not|it[’']?s not) about [^.!?]{1,70}?[.,;:]\s*it[’']?s about\b/i, reason: "builds the sentence on an \"it isn't about X, it's about Y\" contrast" },
  // "Freedom isn't a luxury; it's oxygen." / "being likable isn't incidental, it's part of your reputation"
  { pattern: /\b(isn[’']?t|is not|aren[’']?t|are not)\b[^.!?;]{1,60}?[,;]\s*(it|they|this|that)(['’]s|['’]re| is| are)\b/i, reason: "builds the sentence on an \"isn't X, it's Y\" contrast" },
  // Only as a sentence opener ("Whether you're X or Y, ..."); mid-sentence "whether you're" is plain English.
  { pattern: /(?:^|[.!?]\s+|["'`]\s*)Whether you[’']?re\b/, reason: 'opens with a "whether you\'re X or Y" hedge' },
];

/** Every AI tell in `text`, with the matching words. */
export function findAiTells(text: string): StyleViolation[] {
  const out: StyleViolation[] = [];
  for (const { pattern, reason } of AI_TELLS) {
    const m = text.match(pattern);
    if (m) out.push({ text: m[0], reason });
  }
  return out;
}

/** Turns "x — y" into natural punctuation, sentence by sentence, the way the hand edits did. */
function replaceDashes(text: string): string {
  return text
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => {
      const count = (sentence.match(/\s*[—–]\s*/g) ?? []).length;
      if (count === 0) return sentence;
      // A single dash usually introduces an explanation (colon); a pair brackets an aside (commas).
      // If the sentence already has a colon, a second one would read badly, so fall back to a comma.
      if (count === 1) return sentence.replace(/\s*[—–]\s*/, sentence.includes(':') ? ', ' : ': ');
      return sentence.replace(/\s*[—–]\s*/g, ', ');
    })
    .join(' ')
    .replace(/, ([.;:!?])/g, '$1')
    .replace(/: ([.;:!?])/g, '$1');
}

/**
 * Deterministic cleanup. Number ranges like "300–600" become "300 to 600"
 * first, so replaceDashes doesn't mistake the range dash for punctuation.
 */
export function polishProse(text: string): string {
  let s = text
    .replace(/\\u2014|\\u2013/g, '—') // model sometimes writes the escape as literal text
    .replace(/<\/?[a-z][^>]*>/gi, '') // stray </p> etc.
    .replace(/(\d)\s*[–—]\s*(\d)/g, '$1 to $2'); // 300–600 -> 300 to 600 (hyphens left alone: dates, "14-day")
  s = replaceDashes(s);
  s = s.replace(/\b(\d+\.\d+)(\s*(?:miles?|mi)\b)/g, (_m, n: string, unit: string) => `${Math.round(parseFloat(n))}${unit}`);
  return s
    .replace(/\ba (undertone|upbeat|unusual|early|open|easy|honest|hour)\b/gi, (m, w: string) => `${m[0] === 'A' ? 'An' : 'an'} ${w}`)
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

/** Apply polishProse to every string in a nested structure, skipping keys whose values are markup or labels by design. */
export function polishDeep<T>(value: T, skipKeys: ReadonlySet<string> = new Set(['svg', 'mapSvg', 'chartSvg', 'header'])): T {
  const walk = (v: unknown, key: string): unknown => {
    if (typeof v === 'string') return skipKeys.has(key) ? v : polishProse(v);
    if (Array.isArray(v)) return v.map((x) => walk(x, key));
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x, k)]));
    return v;
  };
  return walk(value, '') as T;
}

export interface StyleViolation {
  text: string;
  reason: string;
}

export interface StyleContext {
  /** Client display name; paragraphs starting with it are flagged. Placeholder names like "Client" are still checked. */
  clientName?: string;
  /**
   * The closest line distance (miles) this prose is allowed to describe. Strength
   * words are flagged when even the closest line is beyond 'primary' tier.
   */
  closestOrbMiles?: number;
  /**
   * Planet -> its closest line distance in this city. Enables a sentence-level
   * check for mixed cities: "your Uranus line sits right on this angle" in a
   * city whose Venus line is 8 miles away but whose Uranus line is 336.
   */
  lineMilesByPlanet?: Record<string, number>;
}

const PLANET_NAMES = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto'];

// Words that sell a line as strong. Only flagged when no line in scope earns them.
const OVERSTATEMENT = /\b(strongly activated|strongest|powerful(ly)?|real support|almost exactly|right on (top of )?(this|the|your)|sits? right on|precisely|direct hit|exact line runs through)\b/i;

// Phrases that state the client's plans back to them. Each was shipped by the narrator at least once.
const INVENTED_INTENT = /\b(weighing (this|a|the) move|the (career )?move you('re| are) (considering|weighing|making)|your career move|moving to be (near|with|closer)|move to be (near|with|closer)|since you('re| are) (moving|relocating|planning)|the relationship you('re| are) moving)\b/i;

function strongestTierAllowed(miles: number | undefined): OrbTier | null {
  return miles === undefined ? 'exact' : tierForMiles(miles);
}

export function findStyleViolations(text: string, ctx: StyleContext = {}): StyleViolation[] {
  const violations: StyleViolation[] = [];
  const paragraphs = text.split(/\n+/).map((p) => p.trim()).filter(Boolean);

  if (/[—–]|\\u2014/.test(text)) violations.push({ text: text.match(/[^.]*(?:[—–]|\\u2014)[^.]*/)?.[0] ?? '', reason: 'uses an em/en dash' });
  const decimal = text.match(/\b\d+\.\d+\s*(?:miles?|mi)\b/);
  if (decimal) violations.push({ text: decimal[0], reason: 'gives a distance with decimals; use whole miles' });

  if (ctx.clientName) {
    const name = ctx.clientName.trim().toLowerCase();
    for (const p of paragraphs) {
      if (name && p.toLowerCase().startsWith(name)) violations.push({ text: p.slice(0, 80), reason: "opens a paragraph with the client's name" });
    }
  }

  const tier = strongestTierAllowed(ctx.closestOrbMiles);
  if (tier && tier !== 'exact' && tier !== 'primary') {
    const m = text.match(OVERSTATEMENT);
    if (m) violations.push({ text: m[0], reason: `describes a line about ${Math.round(ctx.closestOrbMiles!)} miles away as strong; at that distance it is ${tier === 'notable' ? 'noticeable but softer' : 'faint background'}` });
  }

  if (ctx.lineMilesByPlanet) {
    for (const sentence of text.split(/(?<=[.!?])\s+/)) {
      const m = sentence.match(OVERSTATEMENT);
      if (!m) continue;
      const named = PLANET_NAMES.filter((p) => new RegExp(`\\b${p}\\b`).test(sentence) && ctx.lineMilesByPlanet![p] !== undefined);
      // Only flag when every planet the sentence names is past primary tier; "Venus is strong, Uranus faint" is fine.
      if (named.length && named.every((p) => ctx.lineMilesByPlanet![p] > 150)) {
        violations.push({ text: sentence.slice(0, 100), reason: `describes ${named.join('/')} (about ${named.map((p) => Math.round(ctx.lineMilesByPlanet![p])).join('/')} miles away) as strong` });
      }
    }
  }

  const intent = text.match(INVENTED_INTENT);
  if (intent) violations.push({ text: intent[0], reason: "states the client's plans or reasons as fact; their reasons shape tone only" });

  violations.push(...findAiTells(text));

  // Ashleigh's own natal sample (2026-12-08) opened with "your third house (Sun, Jupiter, Uranus)... your
  // second house (Mercury, Venus, Neptune)..." and summed up with "the 2nd, 3rd, and 11th".
  const houseRefs = text.match(/\b(\d{1,2}(st|nd|rd|th)|first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth) house\b/gi)?.length ?? 0;
  const houseList = /\b\d{1,2}(st|nd|rd|th),\s*(the\s+)?\d{1,2}(st|nd|rd|th)\b/i.test(text);
  if (houseList || houseRefs > 2) violations.push({ text: houseList ? 'a list of house numbers' : `${houseRefs} house numbers`, reason: 'leans on house numbers; name the life area in everyday words and mention a house at most once' });

  // The Box Hill run (2026-11) used "rather than" 36 times and ~50 hedges in one report.
  const ratherThan = text.match(/\brather than\b/gi)?.length ?? 0;
  if (ratherThan > 1) violations.push({ text: `"rather than" x${ratherThan}`, reason: 'leans on "rather than" contrasts; use it at most once' });
  // "It's a city that rewards grace, not pushiness." One is a choice; a habit of them reads as generated.
  const notTails = text.match(/,\s+not\s+(?!just\b|only\b)[^,.!?;]{1,30}[.!?]/gi)?.length ?? 0;
  if (notTails > 1) violations.push({ text: `", not X." x${notTails}`, reason: 'ends sentences on ", not X" contrasts; state the point and drop the foil' });
  const hedges = text.match(/\b(may|might|likely|tends? to|could|perhaps)\b/gi)?.length ?? 0;
  const allowed = Math.max(2, paragraphs.length * 2);
  if (hedges > allowed) violations.push({ text: `${hedges} hedge words`, reason: `hedges too much (${hedges}); say strong lines plainly and keep to ${allowed} or fewer` });

  return violations;
}

/** Retry note shared by the generators, so the model gets the same correction format for grounding and style. */
export function styleRetryNote(violations: StyleViolation[]): string {
  if (violations.length === 0) return '';
  return `\n\nYOUR PREVIOUS ATTEMPT BROKE THE HOUSE STYLE. Fix these:\n${violations.map((v) => `- "${v.text}": ${v.reason}`).join('\n')}`;
}
