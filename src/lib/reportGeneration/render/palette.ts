/**
 * Each planet's tag colour: the disc behind its glyph on every line tag, its
 * dot in the lines table and its stroke on the night-sky map (worldMap.ts
 * imports this so the three always agree). Mid-light tints drawn from the
 * Dusk garden palette so an ink glyph reads on the disc and the line reads
 * on night. Its own module so worldMap.ts can import it at runtime without
 * a cycle through template.ts (which imports worldMap.ts).
 */
export const PLANET_COLOR: Record<string, string> = {
  Sun: '#E0B35C',
  Moon: '#CDD5DE',
  Mercury: '#A9BFA3',
  Venus: '#D98C6F',
  Mars: '#C2614A',
  Jupiter: '#93AACB',
  Saturn: '#BDB3A2',
  Uranus: '#7FB8B0',
  Neptune: '#A59CCF',
  Pluto: '#A97D96',
};
