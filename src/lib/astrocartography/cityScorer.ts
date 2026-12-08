/**
 * City Scoring Algorithm for Astrocartography
 * Ported from CityScorer.php
 *
 * Scores cities based on proximity to planetary lines.
 */

import type { AstroLine } from './lineCalculator';
import type { ThemeWeight } from './themes';

export interface CityData {
  name: string;
  country: string;
  lat: number;
  lon: number;
  population: number;
  /**
   * A smaller city (under 1M, not a capital, not in the original hand-picked
   * list). Kept so named-city lookups and "nearest city" pointers can reach
   * more of the map, but automatic picks only use one when no better-known
   * city has a line close enough: a 1-mile line in Tshikapa isn't more useful
   * to a client than a 20-mile line in Warsaw.
   */
  minor?: boolean;
}

export interface LineActivation {
  planet: string;
  angle: string;
  distance: number; // miles
  score: number;
  key: string; // e.g., "Venus_DC"
}

export interface ScoredCity extends CityData {
  totalScore: number;
  activationCount: number;
  lineActivations: LineActivation[];
  bestActivation: LineActivation | null;
}

// Planet weights for scoring
const PLANET_WEIGHTS: Record<string, number> = {
  Sun: 1.0,
  Moon: 0.95,
  Venus: 0.9,
  Jupiter: 0.9,
  Mars: 0.8,
  Saturn: 0.75,
  Mercury: 0.6,
  Pluto: 0.75,
  Uranus: 0.65,
  Neptune: 0.6,
};

// Angle weights
const ANGLE_WEIGHTS: Record<string, number> = {
  MC: 1.0,
  AC: 0.95,
  DC: 0.85,
  IC: 0.75,
};

// Category to preferred angle mapping (for boosting relevant results)
const CATEGORY_ANGLE_BOOSTS: Record<string, Record<string, number>> = {
  sun: { MC: 0.2, AC: 0.15 },
  jupiter: { MC: 0.2 },
  venus: { DC: 0.2, AC: 0.15 },
  moon: { IC: 0.2, DC: 0.15 },
  mercury: { MC: 0.15, AC: 0.15 },
  mars: { MC: 0.2, AC: 0.15 },
};

const MAX_ORB_MILES = 300;
const BONUS_ORB_MILES = 50;
export const MILES_PER_DEGREE = 69;

const DEG_TO_RAD = Math.PI / 180;

/**
 * Calculate longitude difference handling wrap-around
 */
function longitudeDifference(lon1: number, lon2: number): number {
  let diff = Math.abs(lon1 - lon2);
  if (diff > 180) diff = 360 - diff;
  return diff;
}

/**
 * Calculate angular distance between two points (simplified spherical approximation)
 */
function angularDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const latDiff = lat1 - lat2;
  const lonDiff = longitudeDifference(lon1, lon2);
  const avgLat = (lat1 + lat2) / 2;
  const lonDiffAdjusted = lonDiff * Math.cos(avgLat * DEG_TO_RAD);
  return Math.sqrt(latDiff * latDiff + lonDiffAdjusted * lonDiffAdjusted);
}

/**
 * Shift `lon` by whole turns so it lands within 180° of `reference`. Used to
 * unwrap longitudes before any linear (x/y) geometry on a line segment.
 */
function unwrapLongitude(lon: number, reference: number): number {
  let out = lon;
  while (out - reference > 180) out -= 360;
  while (out - reference < -180) out += 360;
  return out;
}

/**
 * Point to line segment distance in degrees
 */
function pointToSegmentDistance(
  px: number, py: number,
  x1: number, y1: number,
  x2: number, y2: number
): number {
  // AC/DC curves are sampled per degree of latitude and cross the antimeridian
  // (e.g. 177° -> -177°). Projecting in raw longitude would treat that as a
  // 354°-wide segment — a phantom line sweeping the whole globe at that
  // latitude, which previously produced false near-zero distances for cities
  // nowhere near the planet's horizon. Unwrap both the far endpoint and the
  // query point relative to the near endpoint first.
  y2 = unwrapLongitude(y2, y1);
  py = unwrapLongitude(py, y1);

  const dx = x2 - x1;
  const dy = y2 - y1;

  if (dx === 0 && dy === 0) {
    const lonDiff = longitudeDifference(py, y1);
    const cosLat = Math.cos(px * DEG_TO_RAD);
    return Math.sqrt((px - x1) ** 2 + (lonDiff * cosLat) ** 2);
  }

  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy)));
  const nearestX = x1 + t * dx;
  const nearestY = y1 + t * dy;

  let lonDiff = Math.abs(py - nearestY);
  if (lonDiff > 180) lonDiff = 360 - lonDiff;

  const cosLat = Math.cos(px * DEG_TO_RAD);
  return Math.sqrt((px - nearestX) ** 2 + (lonDiff * cosLat) ** 2);
}

/**
 * Calculate distance from a point to a line in degrees. Exported for
 * src/lib/reportGeneration/buildFacts.ts, which needs raw per-(planet,angle)
 * orb distances (independent of theme weighting) to decide which placements
 * get a badge/box in a specific city's report section — a different need
 * than this file's own theme-weighted city ranking. Previously this was
 * being re-derived in scripts/relocation-report/facts.ts, deliberately
 * "kept in sync" with this function rather than imported (it was private);
 * exporting it removes that duplication risk for the real pipeline.
 */
export function distanceToLine(lat: number, lon: number, line: AstroLine): number {
  const { points, angle } = line;

  if (points.length === 0) return Infinity;

  // For MC/IC lines (vertical meridians), distance is longitude-based.
  // Meridians converge toward the poles, so a degree of longitude is only
  // cos(latitude) as wide (in miles) at this city's latitude as it is at
  // the equator — without this factor, MC/IC distances are overstated at
  // higher latitudes (AC/DC's curved-line distance already applies it via
  // angularDistance below).
  if (angle === 'MC' || angle === 'IC') {
    const lineLon = points[0].lon;
    return longitudeDifference(lon, lineLon) * Math.cos(lat * DEG_TO_RAD);
  }

  // For AC/DC lines (curved), find closest point on curve
  let minDistance = Infinity;

  // First pass: check nearby points
  for (const point of points) {
    if (Math.abs(point.lat - lat) > 10) continue;
    const dist = angularDistance(lat, lon, point.lat, point.lon);
    minDistance = Math.min(minDistance, dist);
  }

  // Interpolation pass for segments
  if (minDistance === Infinity) {
    for (let i = 0; i < points.length - 1; i++) {
      const p1 = points[i];
      const p2 = points[i + 1];

      if (lat >= Math.min(p1.lat, p2.lat) && lat <= Math.max(p1.lat, p2.lat)) {
        const t = (lat - p1.lat) / (p2.lat - p1.lat);
        const interpolatedLon = p1.lon + t * (unwrapLongitude(p2.lon, p1.lon) - p1.lon);
        const dist = longitudeDifference(lon, interpolatedLon);
        minDistance = Math.min(minDistance, dist);
      }
    }
  }

  // Also do segment-based check for accuracy
  for (let i = 0; i < points.length - 1; i++) {
    const p1 = points[i];
    const p2 = points[i + 1];
    if (Math.abs(p1.lat - lat) > 15 && Math.abs(p2.lat - lat) > 15) continue;

    const dist = pointToSegmentDistance(lat, lon, p1.lat, p1.lon, p2.lat, p2.lon);
    minDistance = Math.min(minDistance, dist);
  }

  return minDistance === Infinity ? 999 : minDistance;
}

/**
 * Score a single city against a set of planetary lines
 */
function scoreCity(
  city: CityData,
  lines: AstroLine[],
  category: string
): ScoredCity {
  const lineActivations: LineActivation[] = [];
  let totalScore = 0;

  for (const line of lines) {
    const distance = distanceToLine(city.lat, city.lon, line);
    const distanceMiles = distance * MILES_PER_DEGREE;

    if (distanceMiles <= MAX_ORB_MILES) {
      // Base score (inverse of distance)
      let baseScore = 1 - (distanceMiles / MAX_ORB_MILES);

      // Bonus for very close lines
      if (distanceMiles <= BONUS_ORB_MILES) {
        baseScore += 0.5 * (1 - distanceMiles / BONUS_ORB_MILES);
      }

      // Planet and angle weights
      const planetWeight = PLANET_WEIGHTS[line.planet] ?? 0.5;
      const angleWeight = ANGLE_WEIGHTS[line.angle] ?? 0.5;

      // Category-specific angle boost
      const angleBoosts = CATEGORY_ANGLE_BOOSTS[category] ?? {};
      const angleBoost = angleBoosts[line.angle] ?? 0;

      const lineScore = baseScore * planetWeight * angleWeight * (1 + angleBoost);

      lineActivations.push({
        planet: line.planet,
        angle: line.angle,
        distance: Math.round(distanceMiles * 10) / 10,
        score: Math.round(lineScore * 1000) / 1000,
        key: `${line.planet}_${line.angle}`,
      });

      totalScore += lineScore;
    }
  }

  // Sort by score descending
  lineActivations.sort((a, b) => b.score - a.score);

  return {
    ...city,
    totalScore: Math.round(totalScore * 100) / 100,
    activationCount: lineActivations.length,
    lineActivations,
    bestActivation: lineActivations[0] ?? null,
  };
}

// Countries to exclude (conflict zones)
const EXCLUDED_COUNTRIES = new Set([
  'Ukraine', 'Russia', 'Syria', 'Yemen', 'Sudan', 'South Sudan',
  'Myanmar', 'Libya', 'Somalia', 'Afghanistan', 'Iraq', 'North Korea',
  'Iran', 'Venezuela', 'Haiti', 'Central African Republic',
  'Mali', 'Burkina Faso', 'Niger', 'Ethiopia', 'Pakistan', 'Lebanon', 'Israel',
  // Added with the GeoNames expansion (2026-12-08), which brought these
  // countries into cities.json for the first time. Same bar as above: active
  // conflict, or close to impossible to move to.
  'Palestinian Territory', 'Democratic Republic of the Congo', 'Chad', 'Eritrea', 'Turkmenistan',
]);

/**
 * Score all cities and return the top results
 */
export function scoreCities(
  cities: CityData[],
  lines: AstroLine[],
  category: string,
  limit: number = 1
): ScoredCity[] {
  const scored: ScoredCity[] = [];

  for (const city of cities) {
    // Skip excluded countries
    if (EXCLUDED_COUNTRIES.has(city.country)) continue;

    const result = scoreCity(city, lines, category);
    if (result.totalScore > 0) {
      scored.push(result);
    }
  }

  // Sort by total score descending
  scored.sort((a, b) => b.totalScore - a.totalScore);

  return scored.slice(0, limit);
}

/**
 * Score a single city against a weighted, multi-planet life-theme blend
 * (e.g. "love" = Venus/DC heavily + Moon/DC lightly), rather than a single
 * planet's lines. Each theme weight independently filters `allLines` down to
 * the (planet, angle) combinations it cares about, so a city's line proximity
 * to *unrelated* planets never affects a theme's score.
 */
function scoreCityForTheme(
  city: CityData,
  allLines: AstroLine[],
  themeWeights: ThemeWeight[]
): ScoredCity {
  const lineActivations: LineActivation[] = [];
  let totalScore = 0;

  for (const tw of themeWeights) {
    const matchingLines = allLines.filter(
      (line) => line.planet === tw.planet && (!tw.angle || line.angle === tw.angle)
    );

    for (const line of matchingLines) {
      const distance = distanceToLine(city.lat, city.lon, line);
      const distanceMiles = distance * MILES_PER_DEGREE;

      if (distanceMiles <= MAX_ORB_MILES) {
        let baseScore = 1 - distanceMiles / MAX_ORB_MILES;
        if (distanceMiles <= BONUS_ORB_MILES) {
          baseScore += 0.5 * (1 - distanceMiles / BONUS_ORB_MILES);
        }

        const angleWeight = ANGLE_WEIGHTS[line.angle] ?? 0.5;
        const lineScore = baseScore * angleWeight * tw.weight;

        lineActivations.push({
          planet: line.planet,
          angle: line.angle,
          distance: Math.round(distanceMiles * 10) / 10,
          score: Math.round(lineScore * 1000) / 1000,
          key: `${line.planet}_${line.angle}`,
        });

        totalScore += lineScore;
      }
    }
  }

  lineActivations.sort((a, b) => b.score - a.score);

  return {
    ...city,
    totalScore: Math.round(totalScore * 100) / 100,
    activationCount: lineActivations.length,
    lineActivations,
    bestActivation: lineActivations[0] ?? null,
  };
}

/**
 * Score and rank all cities for a single weighted life theme.
 */
export function scoreCitiesForTheme(
  cities: CityData[],
  allLines: AstroLine[],
  themeWeights: ThemeWeight[],
  limit: number = 5,
  /** Spread the picks out geographically (pickSpreadCities). Off by default so existing callers keep plain top-N. */
  spread?: SpreadOptions | true
): ScoredCity[] {
  const scored: ScoredCity[] = [];

  for (const city of cities) {
    if (EXCLUDED_COUNTRIES.has(city.country)) continue;
    const result = scoreCityForTheme(city, allLines, themeWeights);
    if (result.totalScore > 0) {
      scored.push(result);
    }
  }

  scored.sort((a, b) => b.totalScore - a.totalScore);
  if (spread) return pickSpreadCities(scored, limit, spread === true ? {} : spread);
  return scored.slice(0, limit);
}

/** Great-circle distance in km between two cities. */
export function kmBetween(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const R = 6371;
  const dLat = (b.lat - a.lat) * DEG_TO_RAD;
  const dLon = (b.lon - a.lon) * DEG_TO_RAD;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * DEG_TO_RAD) * Math.cos(b.lat * DEG_TO_RAD) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export interface SpreadOptions {
  /** Minimum distance between picks, in km. */
  minKm?: number;
  /** A pick must score at least this fraction of the top city's score to count as good enough to spread to. */
  minScoreRatio?: number;
  /** When too few cities clear the bar, fill the gap keeping at least this far apart before falling back to plain score. */
  fallbackMinKm?: number;
}

/**
 * Picks `limit` cities from a best-first list while keeping them apart, so a
 * report doesn't hand someone three neighbours on the same stretch of one
 * line. Found on a real chart: plain top-3 for career was Manchester,
 * Birmingham and Edinburgh, 113 km apart.
 *
 * Greedy in score order: take a city only if it is at least `minKm` from
 * every city already taken and scores at least `minScoreRatio` of the best.
 * If that leaves gaps (a chart whose good lines only cross one region), fill
 * with the best remaining cities above the floor that are `fallbackMinKm`
 * apart, then by score alone,
 * so the customer always gets their full count and never a weak city picked
 * just for being far away.
 */
export function pickSpreadCities(ranked: ScoredCity[], limit: number, opts: SpreadOptions = {}, seed: ScoredCity[] = []): ScoredCity[] {
  const { minKm = 1000, minScoreRatio = 0.4, fallbackMinKm = 500 } = opts;
  if (ranked.length === 0) return [...seed];
  const floor = ranked[0].totalScore * minScoreRatio;
  const picked: ScoredCity[] = [...seed];
  const farFromPicked = (c: ScoredCity, km: number) => picked.every((p) => p.name !== c.name && kmBetween(p, c) >= km);

  for (const c of ranked) {
    if (picked.length >= limit) break;
    if (c.totalScore >= floor && farFromPicked(c, minKm)) picked.push(c);
  }
  for (const c of ranked) {
    if (picked.length >= limit) break;
    if (!picked.includes(c) && c.totalScore >= floor && farFromPicked(c, fallbackMinKm)) picked.push(c);
  }
  for (const c of ranked) {
    if (picked.length >= limit) break;
    if (!picked.some((p) => p.name === c.name)) picked.push(c);
  }
  // Seeded picks keep their place at the front (one per theme, see pickCitiesForThemes).
  return seed.length ? picked : picked.sort((a, b) => b.totalScore - a.totalScore);
}

/**
 * City picks for a customer who chose more than one theme. Scoring the themes
 * as one blend let a single strong line take every slot: Ashleigh's own
 * love + career sample (2026-12-08) got three Saturn MC cities and a short
 * version that had to say "For love, none of these cities has a line close
 * enough to count". Now each theme first gets its own best city (spread from
 * the others where possible), then the remaining slots are filled from the
 * blended ranking with the usual spread rules.
 */
export function pickCitiesForThemes(
  cities: CityData[],
  allLines: AstroLine[],
  themeWeightSets: ThemeWeight[][],
  limit: number,
  opts: SpreadOptions = {}
): ScoredCity[] {
  const { minKm = 1000, minScoreRatio = 0.4 } = opts;
  const seed: ScoredCity[] = [];
  for (const weights of themeWeightSets) {
    if (seed.length >= limit) break;
    const ranked = scoreCitiesForTheme(cities, allLines, weights, 200);
    if (ranked.length === 0) continue;
    const floor = ranked[0].totalScore * minScoreRatio;
    const free = (c: ScoredCity, km: number) => seed.every((s) => s.name !== c.name && kmBetween(s, c) >= km);
    const choice = ranked.find((c) => c.totalScore >= floor && free(c, minKm)) ?? ranked.find((c) => free(c, 0));
    if (choice) seed.push(choice);
  }
  const blended = scoreCitiesForTheme(cities, allLines, themeWeightSets.flat(), 200);
  return pickSpreadCities(blended, limit, opts, seed).slice(0, limit);
}

/**
 * Score and rank all cities across several themes at once, blended by summing
 * each theme's independently-computed score. Useful when a customer selects
 * more than one life area (e.g. "love" + "career") and wants one combined
 * ranking, in addition to (not instead of) each theme's own ranking.
 */
export function scoreCitiesForCombinedThemes(
  cities: CityData[],
  allLines: AstroLine[],
  themeWeightSets: ThemeWeight[][],
  limit: number = 5,
  spread?: SpreadOptions | true
): ScoredCity[] {
  const combinedWeights = themeWeightSets.flat();
  return scoreCitiesForTheme(cities, allLines, combinedWeights, limit, spread);
}
