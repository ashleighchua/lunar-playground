/**
 * "The short version": the page that answers the client's question before
 * the detail. Modelled on the hand-written Fiverr letters and rankings
 * (scripts/fulfil content.ts "The short version" / "Where I would go for
 * love"), which clients answered best to, but built here from facts only:
 * the themes they chose at checkout, LIFE_THEMES weights, and each city's
 * line distances. No LLM call, so nothing on this page needs grounding and
 * nothing on it can say more than the chart does.
 */
import { LIFE_THEMES, THEME_LABELS, SECONDARY_THEME_LINES, themeLabelFor, type ThemeName, type AstroAngle } from '../astrocartography/themes';
import { tierForMiles, type OrbTier } from './tiers';
import { distanceToLine, MILES_PER_DEGREE, type CityData } from '../astrocartography/cityScorer';
import citiesData from '../../data/cities.json';
import type { CityFacts, OrderFacts } from './buildFacts';
import type { Planet, Angle } from './render/template';

const ANGLE_NAME: Record<Angle, string> = { MC: 'Midheaven', IC: 'IC', AC: 'Ascendant', DC: 'Descendant' };

/** How each theme reads in a sentence ("For love, ..."). */
const THEME_PHRASE: Record<ThemeName, string> = {
  love: 'love',
  career: 'work and career',
  luck: 'luck and opportunity',
  transformation: 'big personal change',
  home: 'feeling at home',
  communication: 'ideas and being heard',
  adventure: 'adventure and freedom',
};

/** Distance tier as a weight: a close line counts for more than a distant one. Soft lines never lead an answer. */
const TIER_WEIGHT: Record<OrbTier, number> = { exact: 1, primary: 0.8, notable: 0.5, soft: 0 };

const TIER_WORD: Record<OrbTier, string> = { exact: 'very close', primary: 'strong', notable: 'softer', soft: 'background' };

export interface LineRef {
  planet: Planet;
  angle: Angle;
  miles: number;
}

export interface RankedCity {
  rank: number;
  city: string;
  country: string;
  /** The line that earned the rank (best for the client's themes), or the city's closest full line if none relate. */
  line: LineRef | null;
  /** Short label, e.g. "Love & Relationships · strong" or "Neutral for love". */
  why: string;
}

export interface ShortVersion {
  /** One direct sentence per theme the client chose, plus the closest line overall when it isn't already named. */
  answers: string[];
  ranking: RankedCity[];
  /** Plain caveats: a theme with no line anywhere, neutral cities, a birth time on a sign boundary. */
  honest: string[];
  /** The client's themes as a phrase ("love and work and career"), for the page heading. */
  themePhrase: string;
}

/** Secondary lines (themes.ts), e.g. Venus on the MC counts toward love as "love through your public life". */
const INDIRECT = SECONDARY_THEME_LINES;

function indirectFor(theme: ThemeName, planet: string, angle: string) {
  return INDIRECT[theme]?.find((x) => x.planet === planet && x.angle === angle);
}

function lineScore(theme: ThemeName, planet: string, angle: string, miles: number): number {
  const tier = tierForMiles(miles);
  if (!tier) return 0;
  const w = LIFE_THEMES[theme].find((tw) => tw.planet === planet && (!tw.angle || tw.angle === angle))?.weight ?? indirectFor(theme, planet, angle)?.weight ?? 0;
  return w * TIER_WEIGHT[tier];
}

/** What a line is good for, for the client's themes first: "Love through your public life", else the general theme label. */
function lineLabel(themes: ThemeName[], line: LineRef): string {
  for (const t of themes) {
    const ind = indirectFor(t, line.planet, line.angle);
    if (ind && !LIFE_THEMES[t].some((tw) => tw.planet === line.planet && (!tw.angle || tw.angle === line.angle))) return ind.label;
  }
  return themeLabelFor(line.planet, line.angle as AstroAngle) ?? '';
}

function bestLineFor(city: CityFacts, themes: ThemeName[]): { line: LineRef; score: number } | null {
  let best: { line: LineRef; score: number } | null = null;
  for (const a of city.lineActivations) {
    const score = themes.reduce((sum, t) => sum + lineScore(t, a.planet, a.angle, a.distance), 0);
    if (score > 0 && (!best || score > best.score || (score === best.score && a.distance < best.line.miles))) {
      best = { line: { planet: a.planet as Planet, angle: a.angle as Angle, miles: Math.round(a.distance) }, score };
    }
  }
  return best;
}

function closestFullLine(city: CityFacts): LineRef | null {
  const a = city.lineActivations.find((x) => {
    const tier = tierForMiles(x.distance);
    return tier && tier !== 'soft';
  });
  return a ? { planet: a.planet as Planet, angle: a.angle as Angle, miles: Math.round(a.distance) } : null;
}

function describe(line: LineRef): string {
  return `${line.planet} on your ${ANGLE_NAME[line.angle]}, about ${line.miles} ${line.miles === 1 ? 'mile' : 'miles'} away`;
}

/**
 * When none of the report's cities has a line for a theme, the nearest big
 * city (cities.json) to any of that theme's lines, within 600 miles. Only a
 * pointer for the client to look into: it isn't one of the report's cities.
 * Ashleigh's love + career sample (2026-12-08): her love lines cross open
 * sea, and Halifax (324 mi from Venus DC) was the closest big city.
 */
function nearestCityToTheme(theme: ThemeName, facts: OrderFacts): { city: CityData; line: LineRef } | null {
  const lines = facts.allLines ?? [];
  const wanted = [
    ...LIFE_THEMES[theme].map((t) => ({ planet: t.planet, angle: t.angle })),
    ...(INDIRECT[theme] ?? []).map((t) => ({ planet: t.planet, angle: t.angle })),
  ];
  let best: { city: CityData; line: LineRef } | null = null;
  for (const w of wanted) {
    for (const line of lines.filter((l) => l.planet === w.planet && (!w.angle || l.angle === w.angle))) {
      for (const c of citiesData as CityData[]) {
        const miles = distanceToLine(c.lat, c.lon, line) * MILES_PER_DEGREE;
        if (miles <= 600 && (!best || miles < best.line.miles)) {
          best = { city: c, line: { planet: line.planet as Planet, angle: line.angle as Angle, miles: Math.round(miles) } };
        }
      }
    }
  }
  return best;
}

function joinPhrases(parts: string[]): string {
  return parts.length <= 1 ? parts.join('') : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
}

/** Degrees into the rising sign, from the chart's exact longitude. */
function risingDegree(facts: OrderFacts): number | null {
  const r = facts.chart.rising;
  return r ? ((r.longitude % 30) + 30) % 30 : null;
}

export function buildShortVersion(themes: ThemeName[], facts: OrderFacts, opts: { hasNatalChart: boolean }): ShortVersion {
  const cities = facts.cities;
  const answers: string[] = [];
  const honest: string[] = [];
  const named = new Set<string>();

  for (const theme of themes) {
    const scored = cities
      .map((c) => {
        let best: { line: LineRef; score: number } | null = null;
        for (const a of c.lineActivations) {
          const score = lineScore(theme, a.planet, a.angle, a.distance);
          if (score > 0 && (!best || score > best.score)) best = { line: { planet: a.planet as Planet, angle: a.angle as Angle, miles: Math.round(a.distance) }, score };
        }
        return { city: c, best };
      })
      .filter((x): x is { city: CityFacts; best: { line: LineRef; score: number } } => x.best !== null)
      .sort((a, b) => b.best.score - a.best.score || a.best.line.miles - b.best.line.miles);

    const phrase = THEME_PHRASE[theme];
    if (scored.length === 0) {
      const nearest = nearestCityToTheme(theme, facts);
      answers.push(
        `For ${phrase}, none of these cities has a line close enough to count.` +
          (nearest
            ? ` The nearest big city to one is ${nearest.city.name}, ${nearest.city.country}, about ${nearest.line.miles} miles from your ${nearest.line.planet} on your ${ANGLE_NAME[nearest.line.angle]} line.`
            : ''),
      );
      honest.push(`None of your cities sits near a ${phrase} line. That doesn't make them bad places to be, it just means ${phrase} isn't what the map is pointing at there.`);
      continue;
    }
    const [first, second] = scored;
    named.add(`${first.city.name}|${first.best.line.planet}|${first.best.line.angle}`);
    const via = (l: LineRef) => {
      const ind = indirectFor(theme, l.planet, l.angle);
      return ind ? `, which brings ${ind.label.charAt(0).toLowerCase()}${ind.label.slice(1)}` : '';
    };
    let sentence = `For ${phrase}, look at ${first.city.name} first: ${describe(first.best.line)}${via(first.best.line)}.`;
    // 150-300 miles: say it's a gentle lean so the first line of the report doesn't oversell it.
    if (tierForMiles(first.best.line.miles) === 'notable') sentence += ' That line is on the softer side, so expect a gentle lean in that direction.';
    if (second && second.best.score >= first.best.score * 0.6) {
      named.add(`${second.city.name}|${second.best.line.planet}|${second.best.line.angle}`);
      sentence += ` ${second.city.name} is next, with ${describe(second.best.line)}${via(second.best.line)}.`;
    }
    answers.push(sentence);
  }

  // The closest line in the whole reading, if the theme answers didn't already name it.
  const closest = cities
    .flatMap((c) => {
      const l = closestFullLine(c);
      return l ? [{ city: c, line: l }] : [];
    })
    .sort((a, b) => a.line.miles - b.line.miles)[0];
  if (closest && !named.has(`${closest.city.name}|${closest.line.planet}|${closest.line.angle}`)) {
    const label = themeLabelFor(closest.line.planet, closest.line.angle as AstroAngle);
    answers.push(
      `Your closest line overall is ${describe(closest.line)} in ${closest.city.name}${label ? `, which is about ${label.toLowerCase()}` : ''}.`,
    );
  }

  // Ranking across the report's own cities, by the client's themes together.
  const ranked = cities
    .map((c) => ({ c, best: bestLineFor(c, themes), closest: closestFullLine(c) }))
    .sort((a, b) => (b.best?.score ?? 0) - (a.best?.score ?? 0) || (a.closest?.miles ?? 9999) - (b.closest?.miles ?? 9999));
  const themeNames = joinPhrases(themes.map((t) => THEME_PHRASE[t]));
  const ranking: RankedCity[] = ranked.map(({ c, best, closest: cl }, i) => {
    if (best) {
      const label = lineLabel(themes, best.line);
      const tier = tierForMiles(best.line.miles)!;
      return { rank: i + 1, city: c.name, country: c.country, line: best.line, why: `${label} · ${TIER_WORD[tier]}` };
    }
    if (cl) {
      const label = themeLabelFor(cl.planet, cl.angle as AstroAngle);
      return { rank: i + 1, city: c.name, country: c.country, line: cl, why: `Not a ${themeNames} line${label ? `; good for ${label.toLowerCase()}` : ''}` };
    }
    return { rank: i + 1, city: c.name, country: c.country, line: null, why: 'Neutral ground' };
  });

  for (const c of cities) {
    if (!closestFullLine(c)) {
      honest.push(`${c.name} has no lines close enough to shape your time there. Some people find that restful: it's neutral ground, and what you bring is what you get.`);
    }
  }

  // Ascendant within a degree of a sign boundary: a few minutes of birth-time error changes the rising sign and every house.
  const deg = risingDegree(facts);
  if (opts.hasNatalChart && deg !== null && (deg < 1 || deg > 29) && facts.chart.rising) {
    honest.push(
      `You were born with ${facts.chart.rising.sign} rising right at the edge of the sign. If your birth time is off by a few minutes, your rising sign and houses would shift, though your lines would barely move. If you're not sure of your time, reply to your delivery email and I'll check it.`,
    );
  }

  return { answers, ranking, honest, themePhrase: themeNames };
}

export { THEME_LABELS };
