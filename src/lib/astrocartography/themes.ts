/**
 * Weighted life-theme configuration for astrocartography city scoring.
 *
 * Replaces the old single-planet-per-category model (`CATEGORY_ANGLE_BOOSTS` in
 * cityScorer.ts, still present for the free single-planet /astrocartography page)
 * with an explicit, multi-planet blend per theme — e.g. "love" isn't just Venus,
 * it's Venus weighted heavily plus the Moon weighted lightly. Weights here are
 * the actual mechanism; `ANGLE_WEIGHTS` in cityScorer.ts still separately scores
 * how strong a line type (MC/AC/DC/IC) is in general.
 */

export type ThemeName =
  | 'love'
  | 'career'
  | 'luck'
  | 'transformation'
  | 'home'
  | 'communication'
  | 'adventure';

export type AstroAngle = 'MC' | 'IC' | 'AC' | 'DC';

export interface ThemeWeight {
  planet: string;
  angle?: AstroAngle; // omitted = applies to any angle this planet activates
  weight: number;
}

export const LIFE_THEMES: Record<ThemeName, ThemeWeight[]> = {
  love: [
    { planet: 'Venus', angle: 'DC', weight: 1.0 },
    { planet: 'Venus', angle: 'AC', weight: 0.5 },
    { planet: 'Moon', angle: 'DC', weight: 0.5 },
  ],
  career: [
    { planet: 'Saturn', angle: 'MC', weight: 1.0 },
    { planet: 'Sun', angle: 'MC', weight: 0.6 },
    { planet: 'Jupiter', angle: 'MC', weight: 0.3 },
  ],
  luck: [
    { planet: 'Jupiter', angle: 'MC', weight: 1.0 },
    { planet: 'Jupiter', angle: 'AC', weight: 0.6 },
    { planet: 'Jupiter', angle: 'DC', weight: 0.3 },
  ],
  transformation: [
    { planet: 'Pluto', weight: 1.0 },
    { planet: 'Saturn', weight: 0.4 },
  ],
  home: [
    { planet: 'Moon', angle: 'IC', weight: 1.0 },
    { planet: 'Moon', angle: 'AC', weight: 0.4 },
  ],
  communication: [
    { planet: 'Mercury', angle: 'MC', weight: 0.7 },
    { planet: 'Mercury', angle: 'AC', weight: 0.7 },
  ],
  adventure: [
    { planet: 'Uranus', weight: 0.8 },
    { planet: 'Jupiter', angle: 'AC', weight: 0.5 },
  ],
};

export const THEME_LABELS: Record<ThemeName, string> = {
  love: 'Love & Relationships',
  career: 'Career & Public Life',
  luck: 'Luck & Opportunity',
  transformation: 'Transformation & Depth',
  home: 'Home & Belonging',
  communication: 'Communication & Ideas',
  adventure: 'Adventure & Freedom',
};

/**
 * Lines that serve a theme indirectly, on top of LIFE_THEMES, at a lower
 * weight. Venus on the Midheaven or IC is still a Venus line: the Box Hill
 * Fiverr ranking put Kyoto (Venus MC) second for love, and Ashleigh's own
 * chart has Venus MC 5 miles from Portland. Used by the report's automatic
 * city pick and its "short version"; LIFE_THEMES itself (the free tool's
 * scoring) is unchanged.
 */
export const SECONDARY_THEME_LINES: Partial<Record<ThemeName, (ThemeWeight & { angle: AstroAngle; label: string })[]>> = {
  love: [
    { planet: 'Venus', angle: 'MC', weight: 0.4, label: 'Love through your public life' },
    { planet: 'Venus', angle: 'IC', weight: 0.4, label: 'Love through home and family' },
  ],
};

/** LIFE_THEMES plus the theme's secondary lines, for the report's city pick. */
export function reportThemeWeights(theme: ThemeName): ThemeWeight[] {
  return [...LIFE_THEMES[theme], ...(SECONDARY_THEME_LINES[theme] ?? [])];
}

export function isThemeName(value: string): value is ThemeName {
  return value in LIFE_THEMES;
}

/**
 * The best-matching theme label for a (planet, angle) pair, e.g. for a
 * PlacementBlock header suffix like "JUPITER ON MIDHEAVEN — LUCK &
 * OPPORTUNITY". Deterministic — never LLM output, since checkGrounding has
 * no vocabulary to verify a free-text theme claim against.
 */
export function themeLabelFor(planet: string, angle: AstroAngle): string | null {
  let best: { theme: ThemeName; weight: number } | null = null;
  for (const themeName of Object.keys(LIFE_THEMES) as ThemeName[]) {
    for (const tw of LIFE_THEMES[themeName]) {
      if (tw.planet === planet && (!tw.angle || tw.angle === angle)) {
        if (!best || tw.weight > best.weight) best = { theme: themeName, weight: tw.weight };
      }
    }
  }
  return best ? THEME_LABELS[best.theme] : null;
}
