/**
 * Natal chart wheel — inline SVG, no dependency on template.ts at runtime
 * (only `import type` below, erased at compile time) so template.ts can
 * import this module's render function without a circular runtime import.
 *
 * Whole-sign houses mean a house cusp always falls exactly on a zodiac sign
 * boundary (a multiple of 30°) — so the same 12 evenly-spaced spokes serve
 * double duty as both the zodiac ring's sign divisions and the house
 * divisions. The Ascendant and Midheaven are drawn as their own axis lines,
 * separately, because they generally do NOT land exactly on one of those 12
 * spokes (the Ascendant sits somewhere inside house 1's wedge, not at its
 * edge; the Midheaven's position relative to the 10th-house cusp is a known
 * real quirk of whole-sign systems, not a bug here).
 */
import type { NatalChart, Planet, Angle } from './template';

// Dusk garden palette (design-system/tokens.css). Signs are tinted by element,
// planets sit on the same toned discs as the report's planet table.
const INK = '#23263A';
const CARD = '#FFFDF8';
const LINE = '#D9D1C2';
const LINE_SOFT = '#ECE5D8';
const MOON = '#E8D9B5';
const ELEMENT_FILL = ['#F6E4DB', '#E6ECE2', '#EEF2F4', '#F5EEDC']; // fire, earth, air, water
const ELEMENT_INK = ['#9A4D33', '#4E6450', '#4A5D6E', '#8C6D35'];
const PLANET_DISC: Record<string, [string, string]> = {
  Sun: ['#F6E4DB', '#9A4D33'], Moon: ['#F5EEDC', '#7A5E2C'], Mercury: ['#E6ECE2', '#4E6450'],
  Venus: ['#F6E4DB', '#9A4D33'], Mars: ['#F5EEDC', '#7A5E2C'], Jupiter: ['#E6ECE2', '#4E6450'],
  Saturn: ['#EEF2F4', '#4A5D6E'], Uranus: ['#EEF2F4', '#4A5D6E'], Neptune: ['#E6ECE2', '#4E6450'], Pluto: ['#EEF2F4', '#4A5D6E'],
};
// Jupiter's U+2643 renders mis-shapen in the PDF (see template.ts glyphText); it keeps the monogram.
const PLANET_GLYPH: Record<string, string> = {
  Sun: '☉', Moon: '☽', Mercury: '☿', Venus: '♀', Mars: '♂',
  Jupiter: 'JU', Saturn: '♄', Uranus: '♅', Neptune: '♆', Pluto: '♇',
};
const SIGN_SYMBOLS = ['♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑', '♒', '♓'];
const SYM_FONT = "'Noto Sans Symbols', 'Noto Sans Symbols 2', sans-serif";
const SANS_FONT = "'Figtree', sans-serif";

const CX = 320;
const CY = 320;
const R_OUTER = 286;
const R_ZODIAC_INNER = 246;
const R_SIGN_GLYPH = 266;
const R_HOUSE_RING = 210;
const R_HOUSE_NUM = 228;
const R_HUB = 66;
const R_PLANETS = 165; // chartWheel.test.ts pins this radius (planet at the Ascendant -> cx 155)
const R_TICK_OUTER = 210;
const R_TICK_INNER = 198;
const MIN_PLANET_GAP_DEG = 9;

function normalize360(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

function offsetFromAsc(longitude: number, ascLongitude: number): number {
  return normalize360(longitude - ascLongitude);
}

/** offset=0 -> 9 o'clock (Ascendant), sweeping counterclockwise as offset increases (standard wheel convention). */
function screenPoint(offsetDeg: number, r: number): { x: number; y: number } {
  const theta = ((180 + offsetDeg) * Math.PI) / 180;
  return { x: CX + r * Math.cos(theta), y: CY - r * Math.sin(theta) };
}

function line(offsetDeg: number, rInner: number, rOuter: number, stroke: string, width: number): string {
  const a = screenPoint(offsetDeg, rInner);
  const b = screenPoint(offsetDeg, rOuter);
  return `<line x1="${a.x.toFixed(1)}" y1="${a.y.toFixed(1)}" x2="${b.x.toFixed(1)}" y2="${b.y.toFixed(1)}" stroke="${stroke}" stroke-width="${width}" />`;
}

/**
 * Spreads a list of raw offsets so no two are closer than
 * MIN_PLANET_GAP_DEG, without disturbing points that already have room.
 * Rotates the circle to start just after its largest gap first, so the
 * cascade has the most slack available and wraparound essentially never
 * binds for a realistic 10-planet chart. Tracks original indices throughout
 * (rather than the offset values) so exact conjunctions — two planets at the
 * identical longitude — never collide as map keys.
 */
function spreadOffsets(rawOffsets: number[]): number[] {
  const n = rawOffsets.length;
  if (n === 0) return [];
  const indices = rawOffsets.map((_, i) => i).sort((a, b) => rawOffsets[a] - rawOffsets[b]);

  let gapStartPos = 0;
  let largestGap = -1;
  for (let pos = 0; pos < n; pos++) {
    const nextPos = (pos + 1) % n;
    const current = rawOffsets[indices[pos]];
    const next = rawOffsets[indices[nextPos]] + (nextPos === 0 ? 360 : 0);
    const gap = next - current;
    if (gap > largestGap) {
      largestGap = gap;
      gapStartPos = nextPos;
    }
  }

  const rotatedIndices: number[] = [];
  const rotatedRaw: number[] = [];
  for (let k = 0; k < n; k++) {
    const pos = (gapStartPos + k) % n;
    const idx = indices[pos];
    const wrapped = gapStartPos > 0 && pos < gapStartPos;
    rotatedIndices.push(idx);
    rotatedRaw.push(rawOffsets[idx] + (wrapped ? 360 : 0));
  }

  const spread = [rotatedRaw[0]];
  for (let k = 1; k < n; k++) {
    spread.push(Math.max(rotatedRaw[k], spread[k - 1] + MIN_PLANET_GAP_DEG));
  }

  const result = new Array<number>(n);
  for (let k = 0; k < n; k++) result[rotatedIndices[k]] = normalize360(spread[k]);
  return result;
}

/** Annular sector between two radii, sampled every 2° (simpler than juggling SVG arc sweep flags on a flipped y axis). */
function sector(fromOffset: number, toOffset: number, rInner: number, rOuter: number): string {
  const pts: string[] = [];
  for (let a = fromOffset; a <= toOffset + 0.001; a += 2) {
    const p = screenPoint(a, rOuter);
    pts.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`);
  }
  for (let a = toOffset; a >= fromOffset - 0.001; a -= 2) {
    const p = screenPoint(a, rInner);
    pts.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`);
  }
  return `M ${pts.join(' L ')} Z`;
}

export function renderChartWheelSvg(chart: NatalChart): string {
  if (chart.cusps.length !== 12 || !Number.isFinite(chart.ascendant.longitude)) return '';
  const ascLon = chart.ascendant.longitude;

  const wedges = chart.cusps.map((cuspLon, i) => {
    const offset = offsetFromAsc(cuspLon, ascLon);
    const signIndex = Math.floor(normalize360(cuspLon) / 30) % 12;
    return { offset, signIndex, houseNumber: i + 1 };
  });

  const signRing = wedges
    .map((w) => {
      const el = w.signIndex % 4;
      const p = screenPoint(w.offset + 15, R_SIGN_GLYPH);
      return `<path d="${sector(w.offset, w.offset + 30, R_ZODIAC_INNER, R_OUTER)}" fill="${ELEMENT_FILL[el]}" stroke="${CARD}" stroke-width="3" />` +
        `<text x="${p.x.toFixed(1)}" y="${p.y.toFixed(1)}" text-anchor="middle" dominant-baseline="central" font-family="${SYM_FONT}" font-size="19" fill="${ELEMENT_INK[el]}">${SIGN_SYMBOLS[w.signIndex]}&#xFE0E;</text>`;
    })
    .join('');

  const spokes = wedges.map((w) => line(w.offset, R_HUB, R_ZODIAC_INNER, LINE_SOFT, 1.2)).join('');

  const houseNumbers = wedges
    .map((w) => {
      const p = screenPoint(w.offset + 15, R_HOUSE_NUM);
      return `<text x="${p.x.toFixed(1)}" y="${p.y.toFixed(1)}" text-anchor="middle" dominant-baseline="central" font-family="${SANS_FONT}" font-size="13" fill="#6A6C78">${w.houseNumber}</text>`;
    })
    .join('');

  const axisLine = (angleOffset: number, angle: Angle) => {
    const p = screenPoint(angleOffset, R_OUTER + 22);
    return line(angleOffset, R_HUB, R_OUTER, INK, 1.8) +
      `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="15" fill="${INK}" />` +
      `<text x="${p.x.toFixed(1)}" y="${p.y.toFixed(1)}" text-anchor="middle" dominant-baseline="central" font-family="${SANS_FONT}" font-size="11" font-weight="600" letter-spacing=".5" fill="${MOON}">${angle}</text>`;
  };

  let axes = axisLine(0, 'AC') + axisLine(180, 'DC');
  if (chart.midheaven.longitude != null) {
    const mcOffset = offsetFromAsc(chart.midheaven.longitude, ascLon);
    axes += axisLine(mcOffset, 'MC') + axisLine(normalize360(mcOffset + 180), 'IC');
  }

  const rawOffsets = chart.planets.map((p) => offsetFromAsc(p.longitude, ascLon));
  const displayOffsets = spreadOffsets(rawOffsets);

  const planets = chart.planets
    .map((p: NatalChart['planets'][number], i: number) => {
      const [fill, ink] = PLANET_DISC[p.planet as Planet] ?? ['#EEF2F4', INK];
      const tick = line(rawOffsets[i], R_TICK_INNER, R_TICK_OUTER, INK, 2);
      const dot = screenPoint(displayOffsets[i], R_PLANETS);
      const glyph = PLANET_GLYPH[p.planet as Planet] ?? p.planet.slice(0, 2).toUpperCase();
      const isMono = glyph.length > 1;
      return tick +
        `<circle cx="${dot.x.toFixed(1)}" cy="${dot.y.toFixed(1)}" r="16" fill="${fill}" stroke="${CARD}" stroke-width="2.5" />` +
        `<text x="${dot.x.toFixed(1)}" y="${(dot.y + 0.5).toFixed(1)}" text-anchor="middle" dominant-baseline="central" font-family="${isMono ? SANS_FONT : SYM_FONT}" font-size="${isMono ? 10 : 17}" font-weight="${isMono ? 700 : 400}" fill="${ink}">${glyph}${isMono ? '' : '&#xFE0E;'}</text>`;
    })
    .join('');

  // Hub: a gold crescent on night, the report's one moon motif.
  const hub = `<circle cx="${CX}" cy="${CY}" r="${R_HUB}" fill="${INK}" />` +
    `<circle cx="${CX}" cy="${CY}" r="27" fill="${MOON}" />` +
    `<circle cx="${CX + 11}" cy="${CY - 7}" r="24" fill="${INK}" />`;

  return `
  <svg viewBox="0 0 640 640" style="width:100%;display:block;margin:0 auto;overflow:visible">
    <circle cx="${CX}" cy="${CY}" r="${R_OUTER + 22}" fill="none" stroke="${LINE}" stroke-dasharray="2 7" />
    ${signRing}
    <circle cx="${CX}" cy="${CY}" r="${R_ZODIAC_INNER}" fill="${CARD}" />
    <circle cx="${CX}" cy="${CY}" r="${R_HOUSE_RING}" fill="none" stroke="${LINE}" stroke-width="1" />
    ${spokes}
    ${houseNumbers}
    ${axes}
    ${planets}
    ${hub}
  </svg>`;
}
