/**
 * Relocation report — HTML template, "Dusk garden" design (Dec 2026).
 *
 * Renders a ReportContent object into a single self-contained HTML document.
 * pdf.ts prints it with Chrome's CSS paged media (`preferCSSPageSize`):
 * `@page` sets the A4 margins, the paper background across the whole sheet,
 * the running header and the page number (margin boxes, Chrome 131+), and
 * the named `cover` page gives the front and back covers a full-bleed night
 * sky. That replaced the old two-render cover/footer merge.
 *
 * Presentation only: every value comes from ReportContent exactly as
 * assemble.ts built it. Class names from the previous design (section-title,
 * placement-box, what-to-do, reflect-box, deeper-box, city-section...) are
 * kept on purpose. natalTemplate.ts and scripts/fulfil (which injects
 * hand-written pages by matching this markup) both rely on them.
 */
import { renderChartWheelSvg } from './chartWheel';
import type { ShortVersion } from '../shortVersion';
import { renderWorldMapSvg } from './worldMap';

export type Angle = 'MC' | 'IC' | 'AC' | 'DC';
export type Planet =
  | 'Sun' | 'Moon' | 'Mercury' | 'Venus' | 'Mars'
  | 'Jupiter' | 'Saturn' | 'Uranus' | 'Neptune' | 'Pluto';

export const PLANET_ABBR: Record<Planet, string> = {
  Sun: 'SU', Moon: 'MO', Mercury: 'ME', Venus: 'VE', Mars: 'MA',
  Jupiter: 'JU', Saturn: 'SA', Uranus: 'UR', Neptune: 'NE', Pluto: 'PL',
};

export { PLANET_COLOR } from './palette';
import { PLANET_COLOR } from './palette';

/** Classical astrological glyphs (Unicode, not emoji) — the same symbols astrology software renders on any real chart, matching chartWheel.ts's sign glyphs. */
export const PLANET_SYMBOL: Record<Planet, string> = {
  Sun: '☉', Moon: '☽', Mercury: '☿', Venus: '♀', Mars: '♂',
  Jupiter: '♃', Saturn: '♄', Uranus: '♅', Neptune: '♆', Pluto: '♇',
};

/** Keyed by SIGNS (reportFacts/vocabulary.ts) — same order/glyphs as chartWheel.ts's SIGN_SYMBOLS. */
// The zodiac symbols (unlike the planet symbols above) are registered Unicode
// emoji — without the U+FE0E text-presentation selector they render as
// colorful emoji glyphs on emoji-capable fonts instead of plain typographic
// marks, which is exactly what this is trying to avoid.
const VS15 = '︎';
export const SIGN_SYMBOL: Record<string, string> = {
  Aries: `♈${VS15}`, Taurus: `♉${VS15}`, Gemini: `♊${VS15}`, Cancer: `♋${VS15}`,
  Leo: `♌${VS15}`, Virgo: `♍${VS15}`, Libra: `♎${VS15}`, Scorpio: `♏${VS15}`,
  Sagittarius: `♐${VS15}`, Capricorn: `♑${VS15}`, Aquarius: `♒${VS15}`, Pisces: `♓${VS15}`,
};

/** Deep tone of each angle's card (AC sun/clay, DC moon/gold, MC rising/sage, IC mist). */
export const ANGLE_COLOR: Record<Angle, string> = {
  AC: '#9A4D33',
  DC: '#7A5E2C',
  MC: '#4E6450',
  IC: '#4A5D6E',
};

export const ANGLE_LABEL: Record<Angle, string> = {
  MC: 'Midheaven',
  IC: 'Imum Coeli',
  AC: 'Ascendant',
  DC: 'Descendant',
};

export interface Badge { planet: Planet; angle: Angle }

export interface PlacementBlock {
  planet: Planet;
  angle: Angle;
  header: string; // e.g. "JUPITER ON MIDHEAVEN — CAREER EXPANSION & LUCK"
  /** Whole miles from the city to this line, shown as a tag on the card so the prose doesn't have to say it. */
  miles?: number;
  body: string;
  whatToDo: string;
  reflect: string;
}

export interface SofterInfluence {
  planet: Planet;
  angle: Angle;
  miles: number;
  note: string;
}

export interface CitySection {
  name: string;
  country: string;
  nickname: string;
  tagline: string;
  badges: Badge[];
  intro: string;
  placements: PlacementBlock[];
  softerInfluences?: SofterInfluence[];
  forRomance?: string;
  forCareer?: string;
  combinedEnergy: string[];
  bottomLine: string;
  practicalNote?: { label: string; text: string };
}

export interface SummaryCity {
  name: string;
  country: string;
  lat: number;
  lon: number;
  badges: Badge[];
  nickname: string;
  paragraph: string;
}

/** One highlight card for the "Your Strongest Themes" page — built deterministically in assemble.ts from each city's nearest (strongest) activation and its already-grounded bottomLine, never a fresh LLM call. */
export interface ThemeHighlight {
  city: string;
  country: string;
  planet: Planet;
  angle: Angle;
  headline: string;
  blurb: string;
}

export interface NatalPlanetRow {
  planet: Planet;
  sign: string;
  degree: string; // e.g. "20°52'"
  longitude: number; // raw ecliptic longitude, 0-360 — needed to place this planet on the chart wheel
  house: number;
  description?: string; // omitted for outer planets with no tested per-sign copy
}

export interface BigThreeCard {
  label: 'Sun' | 'Moon' | 'Rising';
  sign: string;
  degree: string;
  house?: number;
  description: string;
}

export interface NatalChart {
  intro: string;
  bigThree: BigThreeCard[];
  planets: NatalPlanetRow[];
  ascendant: { sign: string; degree: string; longitude: number };
  midheaven: { sign: string; degree: string; longitude: number | null };
  /** 12 entries, cusps[0] = house 1's starting ecliptic longitude, etc. (see houses.ts's HouseCusps) — empty when no birth location was available. Drives the chart wheel's house/zodiac spokes; renderChartWheelSvg degrades to '' if this isn't exactly 12 entries. */
  cusps: number[];
}

export interface TocEntry {
  title: string;
  page: number | null; // null until the second render pass fills it in
  indent?: boolean;
  /** Part label printed above this row on the Contents page ("Part one · Your birth chart"). */
  part?: string;
}

export interface ReportContent {
  client: string;
  monthYear: string;
  birth: { dateLabel: string; timeLabel: string; placeLabel: string };
  citiesListLabel: string;
  natalChart?: NatalChart;
  /** points is this line's full lat/lon polyline (from AstroLine), used to draw it on the world map — empty if the source line couldn't be matched (should not happen in practice, see assemble.ts's buildPlanetaryLines). */
  planetaryLines: { planet: Planet; angle: Angle; blurb: string; points: { lat: number; lon: number }[] }[];
  cities: CitySection[];
  summaryCities: SummaryCity[];
  /** Legacy "Your strongest themes" page; only rendered for saved content that predates `shortVersion`. */
  themeHighlights: ThemeHighlight[];
  /** "The short version": direct answers for the client's themes, a ranking and the honest caveats (shortVersion.ts). */
  shortVersion?: ShortVersion;
  toc?: TocEntry[]; // omitted on the first (measurement) render pass
  closingMessage: string;
  /** First-person "If I were you..." editorial synthesis — interpretive, not a fact claim, so it deliberately skips checkGrounding (see generateSection's skipGrounding option). Undefined if generation failed or was skipped (natal-only tier). */
  closingReflection?: string;
}

export function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** Escapes a value for a CSS string literal (the @page running header). */
function cssString(s: string): string {
  return `"${s.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, ' ')}"`;
}

// ---------------------------------------------------------------------------
// Small pieces
// ---------------------------------------------------------------------------

export type Tone = 'sun' | 'moon' | 'rising' | 'mist';
/** Cards that repeat per city cycle through the Big Three tones, in order. */
const CITY_TONES: Tone[] = ['sun', 'moon', 'rising'];
const cityTone = (i: number): Tone => CITY_TONES[i % CITY_TONES.length];

/** Fill + ink for each planet's glyph disc in tables and cards (graphics2.py's PDISC). */
const PLANET_DISC: Record<Planet, [string, string]> = {
  Sun: ['var(--clay-fill)', 'var(--clay-deep)'],
  Moon: ['var(--moon-fill)', 'var(--moon-ink)'],
  Mercury: ['var(--sage-fill)', 'var(--sage-deep)'],
  Venus: ['var(--clay-fill)', 'var(--clay-deep)'],
  Mars: ['var(--moon-fill)', 'var(--moon-ink)'],
  Jupiter: ['var(--sage-fill)', 'var(--sage-deep)'],
  Saturn: ['var(--mist-fill)', 'var(--mist-deep)'],
  Uranus: ['var(--mist-fill)', 'var(--mist-deep)'],
  Neptune: ['var(--sage-fill)', 'var(--sage-deep)'],
  Pluto: ['var(--mist-fill)', 'var(--mist-deep)'],
};

const ANGLE_TONE: Record<Angle, Tone> = { AC: 'sun', DC: 'moon', MC: 'rising', IC: 'mist' };

/**
 * Jupiter's Unicode glyph (U+2643) rendered mis-shapen in this pipeline
 * (verified across Apple Symbols and Noto Sans Symbols 2, and baked into the
 * rasterised PDF, not a preview artifact). It falls back to the two-letter
 * monogram everywhere a glyph is drawn; every other planet/sign renders fine.
 */
function glyphText(planet: Planet): string {
  return planet === 'Jupiter' ? `<span class="mono">${PLANET_ABBR[planet]}</span>` : `${PLANET_SYMBOL[planet]}&#xFE0E;`;
}

/** Planet glyph on a toned disc. `size` in mm. */
function planetDisc(planet: Planet, size = 7.5): string {
  const [fill, ink] = PLANET_DISC[planet];
  return `<span class="disc" style="width:${size}mm;height:${size}mm;background:${fill};color:${ink};font-size:${(size * 1.2).toFixed(1)}pt">${glyphText(planet)}</span>`;
}

/** The line tag: planet glyph on its colour, planet name, angle. Same tag on the map legend, tables and city pages. */
function lineTag(planet: Planet, angle: Angle, compact = false): string {
  return `<span class="tag${compact ? ' tag-compact' : ''}"><span class="d" style="background:${PLANET_COLOR[planet]}">${glyphText(planet)}</span>${compact ? '' : `${planet} `}<span class="a">· ${angle}</span></span>`;
}

function tagRow(badges: Badge[]): string {
  return `<div class="badge-row">${badges.map((b) => lineTag(b.planet, b.angle)).join('')}</div>`;
}

const ORNAMENT = '<div class="orn" role="presentation"><span></span><em>✧ ☽ ✧</em><span></span></div>';

/** Eyebrow + section title + ornament. `title` is plain text (the ToC searches for it); `italic` is the trailing word set in italic clay. */
/**
 * Section heading. No eyebrow label above it: small caps lines like "A note
 * from me" or "Start here" read as template filler (Ashleigh, 2026-12-08).
 */
function sectionHead(opts: { title: string; italic?: string }): string {
  const { title, italic } = opts;
  const titleHtml = italic ? `${esc(title)} <i>${esc(italic)}</i>` : esc(title);
  return `<h2 class="section-title">${titleHtml}</h2>${ORNAMENT}`;
}

/** Ashleigh's walking cat on the 84×58 grid (same shapes as the site's CatSprite). */
export function catSvg(width = 84, body = '#191B2A', onDark = false): string {
  const h = Math.round((width * 58) / 84);
  const legs = [20, 28, 50, 58].map((x) => `<rect x="${x}" y="36" width="6" height="15" rx="3" fill="${body}"/>`).join('');
  return `<svg width="${width}" height="${h}" viewBox="0 0 84 58" style="display:block;overflow:visible" aria-hidden="true">
<ellipse cx="42" cy="55" rx="30" ry="3" fill="${body}" opacity="${onDark ? 0.25 : 0.12}"/>${legs}
<path d="M16 30 C 5 27, 2 14, 9 5" stroke="${body}" stroke-width="5" stroke-linecap="round" fill="none"/>
<ellipse cx="38" cy="32" rx="24" ry="12" fill="${body}"/>
<path d="M54 15 L55 1 L63 10 Z" fill="${body}"/><path d="M65 10 L73 1 L75 15 Z" fill="${body}"/>
<circle cx="64" cy="21" r="13" fill="${body}"/><path d="M56.5 12 L57 5 L61 9.5 Z" fill="#E8B9A6"/>
<ellipse cx="62" cy="20" rx="2.2" ry="2.8" fill="#C9D5C4"/><ellipse cx="70" cy="20" rx="2.2" ry="2.8" fill="#C9D5C4"/>
<circle cx="66.5" cy="25" r="1.3" fill="#C7765A"/>
<path d="M52 28 Q 57 34 62 32" stroke="#9A4D33" stroke-width="3" fill="none" stroke-linecap="round"/>
<circle cx="57" cy="34" r="2.6" fill="#E8D9B5"/></svg>`;
}

/** A few fixed ✦ ✧ on the covers (positions in mm). Fixed, never random: decoration is placed, not scattered. */
function coverStars(pos: [number, number, number, number, string][]): string {
  return pos.map(([x, y, s, o, c]) => `<span class="st" style="left:${x}mm;top:${y}mm;font-size:${s}pt;opacity:${o}">${c}</span>`).join('');
}

// ---------------------------------------------------------------------------
// Page chrome and covers (shared with natalTemplate.ts)
// ---------------------------------------------------------------------------

/**
 * Per-document @page rules: margins, paper background, running header and
 * page number. `docLabel` is the right-hand header ("Relocation Report ·
 * Jo"). The cover page counts as page 1, so Contents is page 2, which is
 * also what pdf.ts's ToC lookup assumes (physical page index + 1).
 */
export function pageCss(docLabel: string): string {
  return `
@page {
  size: A4;
  margin: 22mm 18mm 20mm;
  background: #F3EEE4;
  @top-left { content: "☽  The Lunar Playground"; font-family: 'Figtree', 'Noto Sans Symbols', sans-serif; font-size: 7.5pt; font-weight: 600; letter-spacing: .14em; text-transform: uppercase; color: #6A6C78; vertical-align: bottom; padding-bottom: 4mm; }
  @top-right { content: ${cssString(docLabel)}; font-family: 'Figtree', sans-serif; font-size: 7.5pt; font-weight: 600; letter-spacing: .14em; text-transform: uppercase; color: #6A6C78; vertical-align: bottom; padding-bottom: 4mm; }
  @bottom-center { content: counter(page); font-family: 'Fraunces', serif; font-size: 10pt; color: #6A6C78; }
}
@page cover {
  margin: 0;
  background: #23263A;
  @top-left { content: none; } @top-right { content: none; } @bottom-center { content: none; }
}`;
}

/** Night cover: logo, moon with orbits, title, curved sand horizon with the cat. `titleHtml` sits inside h1.cover-title. */
export function renderCover(opts: { eyebrow: string; titleHtml: string; forLine: string }): string {
  return `
<div class="cover-page">
  ${coverStars([[24, 52, 9, 0.7, '✦'], [60, 34, 6, 0.5, '✧'], [176, 40, 8, 0.7, '✧'], [150, 118, 6, 0.5, '✦'], [30, 112, 7, 0.55, '✧'], [188, 96, 5, 0.5, '✦'], [96, 22, 5, 0.5, '✦']])}
  <div class="cv-logo"><span class="lg"><img src="LOGO_SRC" alt=""></span>The Lunar Playground</div>
  <div class="cv-orbit" style="left:70mm;top:24mm;width:116mm;height:116mm"></div>
  <div class="cv-orbit2" style="left:88mm;top:42mm;width:80mm;height:80mm"></div>
  <div class="cv-moon" style="left:102mm;top:56mm;width:52mm;height:52mm"></div>
  <div class="cv-shade" style="left:114mm;top:50mm;width:48mm;height:48mm"></div>
  <span class="cv-planet" style="left:84mm;top:128mm;width:3mm;height:3mm;background:#8FA58A"></span>
  <span class="cv-planet" style="left:180mm;top:74mm;width:2.4mm;height:2.4mm;background:#C7765A"></span>
  <div class="cv-title">
    <p class="eyebrow">${esc(opts.eyebrow)}</p>
    <h1 class="cover-title">${opts.titleHtml}</h1>
    <p class="cv-for">${esc(opts.forLine)}</p>
  </div>
  <div class="cv-hill"></div>
  <div style="position:absolute;right:30mm;bottom:71mm">${catSvg(92)}</div>
  <div class="cv-base"><span class="eyebrow">www.thelunarplayground.com</span><span class="cv-motto">Let the astrology inform you. Let your instincts decide.</span></div>
</div>`;
}

/** Back cover: optional "go deeper" card, the LUNAR20 ticket, horizon and cat. */
export function renderBackCover(deeperHtml = ''): string {
  return `
<div class="promo-page">
  ${coverStars([[26, 20, 8, 0.6, '✦'], [176, 24, 7, 0.6, '✧'], [96, 104, 6, 0.5, '✦'], [186, 108, 5, 0.5, '✧'], [18, 104, 6, 0.5, '✧']])}
  ${deeperHtml}
  <div class="ticket"${deeperHtml ? '' : ' style="top:70mm"'}>
    <h2 class="promo-title">Ready for your next reading?</h2>
    <div class="promo-code">LUNAR20</div>
    <p class="promo-sub">20% off your next reading</p>
    <div class="perf"></div>
    <p class="promo-url">www.thelunarplayground.com</p>
    <p class="promo-share">Share it with a friend. They get 20% off too.</p>
  </div>
  <div class="cv-hill" style="bottom:-196mm"></div>
  <div style="position:absolute;left:30mm;bottom:27mm">${catSvg(86)}</div>
  <div class="cv-base" style="justify-content:flex-end"><span class="eyebrow">☽ The Lunar Playground</span></div>
</div>`;
}

export function renderClientDetails(rows: [string, string][]): string {
  return `
  <div class="client-info">
    <div>
      <p class="eyebrow" style="color:var(--sage-deep)">Your details</p>
      <dl class="details">${rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
    </div>
    <div class="leaf client-cat">${catSvg(78, '#F3EEE4', true)}</div>
  </div>`;
}

export function renderTocPage(toc: TocEntry[]): string {
  return `
<main class="page toc-section">
  ${sectionHead({ title: 'Contents' })}
  <div class="toc-list">
    ${toc
      .map(
        (e) => `${e.part ? `<p class="eyebrow toc-part">${esc(e.part)}</p>` : ''}<div class="toc-row ${e.indent ? 'toc-indent' : ''}">
      <span class="toc-title">${esc(e.title)}</span>
      <span class="toc-pagenum">${e.page != null ? e.page : ''}</span>
    </div>`,
      )
      .join('')}
  </div>
</main>`;
}

/** "Signed" closing: the cat beside Ashleigh's speech bubble, the sign-off, and the about card. */
export function renderClosing(opts: { reflection?: string; closingMessage: string }): string {
  const { reflection, closingMessage } = opts;
  return `
<main class="page page-break closing-page">
  ${reflection ? sectionHead({ title: 'If I were', italic: 'you…' }) : sectionHead({ title: 'Before you', italic: 'go' })}
  ${
    reflection
      ? `<div class="if-i-were-you">
    <div class="iiwy-cat">${catSvg(70)}</div>
    <div class="bubble">
      <p class="k">Ashleigh</p>
      <div class="if-i-were-you-label">If I were you…</div>
      <p>${esc(reflection)}</p>
    </div>
  </div>`
      : ''
  }
  <div class="signoff">
    <p class="closing-message">${esc(closingMessage)}</p>
    <p class="signature-text">Warmly,</p>
    <p class="signature-name">Ashleigh @ The Lunar Playground</p>
  </div>
  <div class="about-box">
    <span class="disc about-logo"><img src="LOGO_SRC" alt=""></span>
    <div>
      <p class="eyebrow" style="color:var(--sage-deep)">About The Lunar Playground</p>
      <p>I'm Ashleigh. I got into astrology the way most people do: someone sent me a meme about my sign and it was annoyingly accurate. Years of meditation and a soft spot for psychology later, I use it to help people understand themselves and then make choices on purpose. I once moved countries because my chart pointed somewhere. It worked. Yours won't decide anything for you, but it can show you where to look.</p>
    </div>
  </div>
</main>`;
}

// ---------------------------------------------------------------------------
// Birth chart (shared with natalTemplate.ts)
// ---------------------------------------------------------------------------

const BIG_THREE_STYLE: Record<BigThreeCard['label'], { tone: Tone; glyph: string }> = {
  Sun: { tone: 'sun', glyph: '☉' },
  Moon: { tone: 'moon', glyph: '☽' },
  Rising: { tone: 'rising', glyph: '✧' },
};

function signLabel(sign: string): string {
  return `<span class="sign-glyph">${SIGN_SYMBOL[sign] ?? ''}</span> ${esc(sign)}`;
}

/**
 * Part One: chart wheel beside the Big Three, then the planet table and the
 * Ascendant/Midheaven cards. Exported on its own so natalTemplate.ts can put
 * its domain sections between this and `renderChartShowsCards`.
 */
export function renderBirthChartOverview(chart: NatalChart): string {
  const wheel = renderChartWheelSvg(chart);
  // ~560 characters is what fits beside the wheel at A4; past that the side column spills.
  const longBigThree = chart.bigThree.reduce((n, b) => n + b.description.length, 0) > 560;
  const bigThree = chart.bigThree
    .map((b) => {
      const s = BIG_THREE_STYLE[b.label];
      return `<div class="big-three-card tone-${s.tone}">
        <span class="disc" style="width:11mm;height:11mm;background:var(--t-fill);color:var(--t-ink);font-size:14pt">${s.glyph}&#xFE0E;</span>
        <div>
          <div class="big-three-label">${esc(b.label)}</div>
          <div class="big-three-sign">${signLabel(b.sign)}</div>
          <div class="big-three-degree">${esc(b.degree)}${b.house ? ` · House ${b.house}` : ''}</div>
        </div>
        <p>${esc(b.description)}</p>
      </div>`;
    })
    .join('');

  return `
<main class="page page-break">
  ${sectionHead({ title: 'Your birth', italic: 'chart' })}
  <p class="lede">${esc(chart.intro)}</p>

  <div class="tip chart-primer"><span class="k">A quick primer</span>Each planet sits in a <strong>sign</strong>, which sets its flavour, and a <strong>house</strong>, one of 12 areas of life such as relationships, work or rest. Your <strong>Ascendant</strong> and <strong>Midheaven</strong> are points on the chart rather than planets. The Ascendant is how you come across at first. The Midheaven is where you're headed in public life.</div>

  ${
    !wheel
      ? `<div class="grid3 big-three-row">${bigThree}</div>`
      : longBigThree
        ? // Long descriptions outgrow a side column (Ashleigh's natal sample pushed Rising onto its own page): wheel on top, cards full width below.
          `<div class="chart-wheel-wrap wheel-centred">${wheel}</div><div class="big-three-stack">${bigThree}</div>`
        : `<div class="chartrow"><div class="chart-wheel-wrap">${wheel}</div><div class="big-three-col">${bigThree}</div></div>`
  }

  <h3 class="sub-title page-top">Your planets</h3>
  <table class="natal-table">
    <thead><tr><th colspan="2">Planet</th><th>Sign</th><th>Degree</th><th>House</th></tr></thead>
    <tbody>
      ${chart.planets
        .map(
          (p) => `<tr>
        <td style="width:12mm">${planetDisc(p.planet, 7.5)}</td>
        <td class="natal-planet">${esc(p.planet)}</td>
        <td>${signLabel(p.sign)}</td>
        <td class="deg">${esc(p.degree)}</td>
        <td><span class="pill">House ${p.house}</span></td>
      </tr>`,
        )
        .join('')}
    </tbody>
  </table>

  <div class="grid2 angles-row">
    <div class="angle-card tone-rising"><div class="k">Ascendant</div><div class="angle-card-value">${signLabel(chart.ascendant.sign)} ${esc(chart.ascendant.degree)}</div></div>
    <div class="angle-card tone-moon"><div class="k">Midheaven</div><div class="angle-card-value">${signLabel(chart.midheaven.sign)} ${esc(chart.midheaven.degree)}</div></div>
  </div>
</main>`;
}

/**
 * "What your chart shows": one card per planet with a `description`
 * (optional so a consumer can leave out planets covered elsewhere; natal-only
 * fills it for Uranus/Neptune/Pluto alone).
 */
export function renderChartShowsCards(chart: NatalChart): string {
  const rows = chart.planets.filter((p) => p.description);
  if (rows.length === 0) return '';
  return `
<main class="page page-break">
  <h2 class="section-title is-sub">What your chart shows</h2>
  ${rows
    .map(
      (p) => `<div class="placement-box pc">
      ${planetDisc(p.planet, 10)}
      <div><h3>${esc(p.planet)} in ${esc(p.sign)}</h3><p>${esc(p.description!)}</p></div>
      <span class="pill">House ${p.house}</span>
    </div>`,
    )
    .join('\n')}
</main>`;
}

/** Explicitly promises astrocartography content follows — relocation/combined tier only. Keep the opening <main> tag as is: scripts/fulfil injects pages before it. */
export function renderChartTravelsBridge(): string {
  return `
<main class="page page-break bridge-section">
  ${sectionHead({ title: 'How your chart', italic: 'travels' })}
  <p class="lede">Your birth chart belongs to one moment and one place: the time and city at the front of this report. It describes you wherever you go. Your Sun, Moon and every planet above stay put in your chart, wherever you're standing.</p>
  <p>Astrocartography asks a different question about the same planets. At the moment you were born, where else on Earth was each one rising, setting, overhead or underfoot? Those places become lines on a map. Near a line, that planet's part of you gets more room. You're still you there, with that side of you turned up.</p>
  <div class="grid2" style="margin-top:9mm">
    <div class="card tone-sun"><div class="k">So far</div><p class="serif-note">The pages so far told you what each planet means for you, personally, wherever you are.</p></div>
    <div class="card tone-rising"><div class="k">Next</div><p class="serif-note">The pages that follow tell you where in the world those same meanings get amplified.</p></div>
  </div>
</main>`;
}

/**
 * `includeBridge` renders "How your chart travels" — true for the
 * relocation/combined report, wrong for a standalone natal reading.
 */
export function renderNatalChart(chart: NatalChart, options: { includeBridge?: boolean } = {}): string {
  const { includeBridge = true } = options;
  return `
${renderBirthChartOverview(chart)}

${renderChartShowsCards(chart)}

${includeBridge ? renderChartTravelsBridge() : ''}
`;
}

// ---------------------------------------------------------------------------
// Relocation sections
// ---------------------------------------------------------------------------

/**
 * Titles used both as ToC entries and as the exact search strings pdf.ts
 * looks for in each page's extracted text. Keep them identical to the
 * rendered heading text (an italic tail word extracts as part of the same
 * phrase), or the page lookup silently misses. scripts/fulfil/render.ts
 * matches a few of these by name too.
 */
export function buildTocEntries(content: ReportContent): TocEntry[] {
  const entries: TocEntry[] = [{ title: 'Introduction', page: null }];

  if (content.shortVersion) {
    entries.push({ title: 'The short version', page: null });
  } else if (content.themeHighlights.length > 0) {
    entries.push({ title: 'Your strongest themes', page: null });
  }

  const hasChart = Boolean(content.natalChart);
  if (content.natalChart) {
    entries.push({ title: 'Your birth chart', page: null, part: 'Part one · Your birth chart' });
    if (content.natalChart.planets.some((p) => p.description)) {
      entries.push({ title: 'What your chart shows', page: null, indent: true });
    }
    entries.push({ title: 'How your chart travels', page: null });
  }

  entries.push({ title: 'What is astrocartography?', page: null, part: hasChart ? 'Part two · Astrocartography' : undefined });
  entries.push({ title: 'The planetary lines in your reading', page: null, indent: true });
  entries.push({ title: 'Lines at each location', page: null, indent: true });
  entries.push({ title: 'Your cities on the map', page: null, indent: true });

  for (const city of content.cities) {
    entries.push({ title: `${city.name}, ${city.country}`, page: null, indent: true });
  }

  entries.push({ title: 'Summary', page: null });
  if (content.cities.some((c) => c.placements.length > 0)) entries.push({ title: 'Your next 30 days', page: null });
  if (content.closingReflection) entries.push({ title: 'If I were you', page: null });

  return entries;
}

/** Placement headers arrive as "VENUS ON DESCENDANT — LOVE & PARTNERSHIP"; the card shows a sentence-case title and the theme label as an eyebrow. */
function placementTheme(header: string): string {
  const i = header.indexOf(' — ');
  return i === -1 ? '' : header.slice(i + 3);
}

function renderPlacement(p: PlacementBlock): string {
  const theme = placementTheme(p.header);
  return `
  <div class="placement-box">
    <div class="pb-head">${lineTag(p.planet, p.angle)}<h3>${esc(p.planet)} on the ${esc(ANGLE_LABEL[p.angle])}</h3>${p.miles != null ? `<span class="mi">About ${p.miles} ${p.miles === 1 ? 'mile' : 'miles'} away</span>` : ''}</div>
    ${theme ? `<p class="k pb-theme">${esc(theme)}</p>` : ''}
    <p>${esc(p.body)}</p>
    <div class="what-to-do">
      <div class="what-to-do-label">What to do here</div>
      <p>${esc(p.whatToDo)}</p>
    </div>
    <div class="reflect-box">
      <div class="reflect-box-label">Reflect</div>
      <p>${esc(p.reflect)}</p>
    </div>
  </div>`;
}

/** Keep `<section class="city-section` and `<h2 class="city-name">Name, ` as they are: scripts/fulfil finds city pages by them. */
function renderCity(city: CitySection, i: number, total: number): string {
  const tone = cityTone(i);
  const softer = city.softerInfluences?.length
    ? `
    <div class="softer-influences">
      <div class="softer-label">Softer influences</div>
      <p class="softer-intro">${city.softerInfluences.length === 1 ? 'This line runs further out from the city, so it sits in the background here.' : 'These lines run further out from the city, so they sit in the background here.'}</p>
      ${city.softerInfluences
        .map((s) => `<p class="softer-line">${lineTag(s.planet, s.angle)} <span class="mi">${Math.round(s.miles)} miles away</span><br>${esc(s.note)}</p>`)
        .join('')}
    </div>`
    : '';

  const romanceCareer =
    city.forRomance || city.forCareer
      ? `
    <div class="rc-row">
      ${city.forRomance ? `<div class="rc-box rc-romance tone-sun"><div class="rc-label">For romance</div><p>${esc(city.forRomance)}</p></div>` : ''}
      ${city.forCareer ? `<div class="rc-box rc-career tone-rising"><div class="rc-label">For career</div><p>${esc(city.forCareer)}</p></div>` : ''}
    </div>`
      : '';

  return `
  <section class="city-section page-break">
    <div class="cityhead tone-${tone}">
      <p class="eyebrow" style="color:var(--t-ink)">Destination ${i + 1} of ${total} · ${esc(city.country)}</p>
      <h2 class="city-name">${esc(city.name)}, ${esc(city.country)}</h2>
      <p class="city-nickname">${esc(city.nickname)}</p>
      <div class="leaf cityleaf">☍&#xFE0E;</div>
    </div>
    ${tagRow(city.badges)}
    <p class="lede city-intro">${esc(city.intro)}</p>

    ${city.placements.map(renderPlacement).join('\n')}
    ${softer}
    ${romanceCareer}

    ${
      // With one line there's nothing to combine: the paragraph only restated the placement box.
      city.placements.length > 1 && city.combinedEnergy.length > 0
        ? `<div class="combined-energy">
      <div class="combined-label">How they work together</div>
      ${city.combinedEnergy.map((p) => `<p>${esc(p)}</p>`).join('\n')}
    </div>`
        : ''
    }

    <div class="bottom-line">
      <span class="k">The bottom line</span>
      <div class="v">${esc(city.bottomLine)}</div>
    </div>

    ${city.practicalNote ? `<div class="practical-note"><div class="practical-note-label">${esc(city.practicalNote.label)}</div><p>${esc(city.practicalNote.text)}</p></div>` : ''}
  </section>`;
}

function renderLinesTable(cities: SummaryCity[]): string {
  const allBadges: Badge[] = [];
  const seen = new Set<string>();
  for (const c of cities) {
    for (const b of c.badges) {
      const key = `${b.planet}_${b.angle}`;
      if (!seen.has(key)) {
        seen.add(key);
        allBadges.push(b);
      }
    }
  }
  // Full tags stop fitting the A4 width past four columns; fall back to glyph + angle.
  const compact = allBadges.length > 4;

  return `
  <table class="lines-table">
    <thead>
      <tr>
        <th class="loc-col">Location</th>
        ${allBadges.map((b) => `<th>${lineTag(b.planet, b.angle, compact)}</th>`).join('')}
      </tr>
    </thead>
    <tbody>
      ${cities
        .map(
          (c) => `<tr>
        <td class="loc-col">${esc(c.name)}</td>
        ${allBadges
          .map((b) => {
            const has = c.badges.some((x) => x.planet === b.planet && x.angle === b.angle);
            return `<td>${has ? `<span class="dot" style="background:${PLANET_COLOR[b.planet]}"></span>` : ''}</td>`;
          })
          .join('')}
      </tr>`,
        )
        .join('')}
    </tbody>
  </table>
  <p class="table-note">A dot means the line runs through or near that location.</p>`;
}

const COUNT_WORDS = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];

/** True when every city sits inside a ~12° box, i.e. their markers overlap on a whole-world map. */
function citiesClustered(cities: SummaryCity[]): boolean {
  if (cities.length < 2) return false;
  const lats = cities.map((c) => c.lat);
  const lons = cities.map((c) => c.lon);
  return Math.max(...lats) - Math.min(...lats) < 12 && Math.max(...lons) - Math.min(...lons) < 12;
}

function renderSummaryCity(c: SummaryCity, i: number): string {
  const tone = cityTone(i);
  const first = c.badges[0];
  return `
  <div class="summary-city tone-${tone}">
    <div class="leaf summary-leaf">${first ? glyphText(first.planet) : '☍&#xFE0E;'}</div>
    <div>
      <div class="summary-head">
        <strong>${esc(c.name)}, ${esc(c.country)}</strong>
        <span>${c.badges.map((b) => lineTag(b.planet, b.angle)).join('')}</span>
      </div>
      <p class="summary-nickname">${esc(c.nickname)}</p>
      <p>${esc(c.paragraph)}</p>
    </div>
  </div>`;
}

function renderThemeHighlight(h: ThemeHighlight, i: number): string {
  return `
  <div class="card theme-highlight-card tone-${cityTone(i)}">
    <div class="leaf theme-leaf">${glyphText(h.planet)}</div>
    <div class="k">${esc(h.country)}</div>
    <div class="theme-city">${esc(h.city)}</div>
    ${lineTag(h.planet, h.angle)}
    <p><b>${esc(h.headline)}.</b> ${esc(h.blurb)}</p>
  </div>`;
}

function renderThemeHighlights(highlights: ThemeHighlight[]): string {
  return `
<main class="page page-break">
  ${sectionHead({ title: 'Your strongest', italic: 'themes' })}
  <p class="lede">Before the detail: the strongest line in each place you're considering.</p>
  <div class="grid3" style="margin-top:7mm">
    ${highlights.map(renderThemeHighlight).join('')}
  </div>
  <div class="tip" style="margin-top:10mm"><span class="k">Reading the line tags</span>Each tag shows a planet (its glyph and colour) and the angle it sits on, so <b>Venus · DC</b> means Venus on your Descendant. You'll see the same tags and colours on the map and the city pages.</div>
</main>`;
}

/**
 * "The short version": the client's question answered before the detail,
 * a ranking of their cities for the themes they chose, and the honest
 * caveats. Every word comes from shortVersion.ts (facts + fixed copy).
 */
function renderShortVersion(sv: ShortVersion): string {
  const rows = sv.ranking
    .map(
      (r) => `<tr>
        <td class="rank">${r.rank}</td>
        <td class="loc-col">${esc(r.city)}</td>
        <td>${r.line ? `${lineTag(r.line.planet, r.line.angle)}<span class="mi">${r.line.miles} mi</span>` : '<span class="mi">No close lines</span>'}</td>
        <td class="why">${esc(r.why)}</td>
      </tr>`,
    )
    .join('');
  return `
<main class="page page-break short-version">
  ${sectionHead({ title: 'The short', italic: 'version' })}
  <div class="answers">${sv.answers.map((a, i) => `<p${i === 0 ? ' class="lede"' : ''}>${esc(a)}</p>`).join('')}</div>

  <h3 class="sub-title">Your cities for ${esc(sv.themePhrase)}</h3>
  <table class="rank-table">
    <thead><tr><th></th><th>City</th><th>Line</th><th>What it's for</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
  <p class="table-note">Ranked only by your chart. If a place matters to you for other reasons, that's a fine reason too.</p>

  ${
    sv.honest.length
      ? `<div class="tip honest"><span class="k">The honest part</span>${sv.honest.map((h) => `<p>${esc(h)}</p>`).join('')}</div>`
      : ''
  }
</main>`;
}

const ANGLE_NOTES: { angle: Angle; lead: string; text: string }[] = [
  { angle: 'AC', lead: 'The eastern horizon.', text: 'Planets here affect how you present yourself and how others first perceive you.' },
  { angle: 'DC', lead: 'The western horizon.', text: 'Planets here influence partnerships, relationships, and one-on-one connections.' },
  { angle: 'MC', lead: 'The highest point in the sky.', text: 'Planets here shape your public image, career, and visibility.' },
  { angle: 'IC', lead: 'The lowest point.', text: 'Planets here affect your inner world, home life, and private self.' },
];

/**
 * Week 2 of "Your next 30 days": the side of you each city's main line
 * brings out, as something to try for a week before going anywhere. Keyed by
 * planet only (the angle changes where it shows up, not what it is), and
 * fixed copy rather than LLM prose, so it adds no placement claim the report
 * doesn't already make. Ashleigh, 2026-12-08: the old Week 2 reused each
 * city page's "what to do here", which says "here" meaning the city and
 * didn't make sense as something to do at home.
 */
export const PLANET_SIDE: Record<Planet, { side: string; tryIt: string }> = {
  Sun: { side: 'Being seen and taking the lead', tryIt: 'Put yourself at the front once this week. Run the meeting, or share your work under your own name.' },
  Moon: { side: 'Feeling settled and looked after', tryIt: 'Make your days feel like home on purpose. Cook properly and keep one evening with nothing in it.' },
  Mercury: { side: 'Ideas, conversation and learning', tryIt: 'Start one conversation a day that you would normally skip, or sign up to learn something small.' },
  Venus: { side: 'Being liked for your taste and warmth', tryIt: 'Leave your own taste in something you share this week, in how you dress or in what you make.' },
  Mars: { side: 'Drive and going after what you want', tryIt: "Pick one thing you've been circling and go after it directly, without waiting to feel ready." },
  Jupiter: { side: 'Growth and saying yes', tryIt: 'Say yes to one invitation or opportunity you would usually talk yourself out of.' },
  Saturn: { side: 'Being respected for solid, finished work', tryIt: 'Choose one piece of work, give it a real deadline, and finish it properly.' },
  Uranus: { side: 'Change and doing things your own way', tryIt: 'Break one routine on purpose and do it the way you actually want to.' },
  Neptune: { side: 'Imagination and softer edges', tryIt: 'Give half an hour a day to something with no goal, like music, drawing or a long walk.' },
  Pluto: { side: 'Deep change and letting go', tryIt: "Let go of one thing you've kept out of habit, and notice what fills the space." },
};

/** Cities grouped by the planet of their main line (placements[0]), in report order. */
export function citySides(cities: CitySection[]): { planet: Planet; cities: string[] }[] {
  const groups: { planet: Planet; cities: string[] }[] = [];
  for (const c of cities) {
    const planet = c.placements[0]?.planet;
    if (!planet) continue;
    const g = groups.find((x) => x.planet === planet);
    if (g) g.cities.push(c.name);
    else groups.push({ planet, cities: [c.name] });
  }
  return groups;
}

/**
 * "Your next 30 days": turns the reading into a month of small, real steps.
 *
 * Fixed, non-astrological scaffolding (notice, try a side of you on, get
 * closer, decide the next step) plus PLANET_SIDE for Week 2. No LLM call
 * and no new placement claims, so the facts -> prose -> grounding contract
 * is untouched. The reader picks; the page never ranks the cities.
 *
 * Keep `<main class="page page-break next-steps">`: scripts/fulfil drops this
 * page by that hook when an order has its own hand-written test-drive pages.
 */
export function renderNextSteps(cities: CitySection[]): string {
  const groups = citySides(cities);
  if (groups.length === 0) return '';
  const sides = groups
    .map((g) => `<li><strong>${esc(PLANET_SIDE[g.planet].side)}</strong> <span class="try-cities">(${esc(g.cities.join(', '))})</span><br>Try: ${esc(PLANET_SIDE[g.planet].tryIt)}</li>`)
    .join('');
  const week2 =
    groups.length > 1
      ? `<h3>Try it on before you go</h3><p>Each city brings out a different side of you, and you can try that side on now, where you live. Pick one experiment and live it for the week.</p><ul class="try-list">${sides}</ul><p>At the end of the week, write down whether it felt like you or like a costume. The one that felt most like you points to your city.</p>`
      : `<h3>Try it on before you go</h3><p>All your cities bring out the same side of you, and you can try it on now, where you live. Live this for the week:</p><ul class="try-list">${sides}</ul><p>At the end of the week, write down whether it felt like you or like a costume.</p>`;
  return `
<main class="page page-break next-steps">
  ${sectionHead({ title: 'Your next 30', italic: 'days' })}
  <p class="lede">Reading about a place is not the same as living there. Here's a month to find out what you actually feel, before you pack a box.</p>

  <ol class="weeks">
    <li class="week tone-sun">
      <span class="wk">Week 1</span>
      <div><h3>Notice</h3><p>Go back to the Reflect questions on each city page. Write one honest line for each. Don't pick a winner yet.</p></div>
    </li>
    <li class="week tone-moon">
      <span class="wk">Week 2</span>
      <div>${week2}</div>
    </li>
    <li class="week tone-rising">
      <span class="wk">Week 3</span>
      <div><h3>Get closer</h3><p>Close the gap between the idea and the real place. Book a short trip if you can. If you can't, find people who live there, follow its local news, and look up what rent and a normal Tuesday actually cost.</p></div>
    </li>
    <li class="week tone-mist">
      <span class="wk">Week 4</span>
      <div><h3>Choose your next step</h3><p>Read your Week 1 notes again and see what changed. You don't have to decide on a move. Decide on the next step: another visit, a longer stay, or letting it go.</p>
        <div class="reflect-box">
          <div class="reflect-box-label">Day 30 check-in</div>
          <p>After a month of living with the idea, which place still feels like yours? What's the smallest real step toward it?</p>
        </div>
      </div>
    </li>
  </ol>
</main>`;
}

export function renderReportHtml(content: ReportContent): string {
  const deeper = `<div class="deeper-box">
    <div class="deeper-label">Want to go deeper?</div>
    <p>Serious about one city? A <strong>Relocation Chart Reading</strong> recasts your whole chart for that place, so you can see which parts of your life land where and how your Ascendant and Midheaven shift. Reply to your delivery email and ask me about it.</p>
  </div>`;
  const n = content.summaryCities.length;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>Relocation Report | The Lunar Playground</title>
<style>
${CSS}
${pageCss(`Relocation Report · ${content.client}`)}
</style>
</head>
<body>

${renderCover({
  eyebrow: `Astrocartography reading · ${content.monthYear}`,
  titleHtml: 'Relocation <i>Report</i>',
  forLine: `Prepared for ${content.client} · ${content.citiesListLabel}`,
})}

${content.toc ? renderTocPage(content.toc) : ''}

<main class="page page-break">
  ${sectionHead({ title: 'Introduction' })}
  <p class="lede intro-lead">Thanks for trusting me with this. This reading lays your birth chart over a map of the world, so you can see where each part of it gets louder.</p>
  <p>The idea is simple. You aren't quite the same person everywhere. One city makes love feel easier, another gets your work moving. Each <strong>planetary line</strong> marks where one part of your chart gets turned up, and this reading checks which lines run through the places you're considering. Treat it as a heads-up about what tends to come up there. It can't promise what will happen.</p>
  <!-- Used to say "Swiss Ephemeris"; the engine is astronomy-engine (src/lib/ephemeris.ts). Keep this claim true. -->
  <p>Your chart is calculated from precise planetary positions, and every line is checked against it before this reaches you. The places in this reading: <strong>${esc(content.citiesListLabel)}</strong>.</p>
  ${renderClientDetails([
    ['Client', content.client],
    ['Date of birth', content.birth.dateLabel],
    ['Time', content.birth.timeLabel],
    ['Place of birth', content.birth.placeLabel],
    ['Locations analysed', content.citiesListLabel],
  ])}
</main>

${content.shortVersion ? renderShortVersion(content.shortVersion) : content.themeHighlights.length > 0 ? renderThemeHighlights(content.themeHighlights) : ''}

${content.natalChart ? renderNatalChart(content.natalChart) : ''}

<main class="page page-break">
  ${sectionHead({ title: 'What is', italic: 'astrocartography?' })}
  <p class="lede">Your birth chart${content.natalChart ? ' on the previous pages' : ''} shows where the planets were at the moment you were born, seen from ${esc(content.birth.placeLabel)}. Born at that same moment somewhere else, you'd have seen them in different spots in your sky.</p>
  <p>Astrocartography maps those differences across the world. Each line marks where a planet was rising, setting, overhead or underfoot at your birth. Spend time near one and that planet's themes tend to show up more. The four angles below are the same ones in your birth chart, drawn as lines across the map.</p>

  <h3 class="sub-title">Quick reference: the four angles</h3>
  <div class="grid2 glossary-grid">
    ${ANGLE_NOTES.map(
      (a) => `<div class="card angle-ref tone-${ANGLE_TONE[a.angle]}"><div class="ab"><b>${a.angle}</b><span class="k">${ANGLE_LABEL[a.angle]}</span></div><p><strong>${a.lead}</strong> ${a.text}</p></div>`,
    ).join('')}
  </div>
</main>

<main class="page page-break">
  <h2 class="section-title is-sub">The planetary lines in your reading</h2>
  ${content.planetaryLines
    .map(
      (l) => `<div class="card pl-line"><div class="pb-head">${lineTag(l.planet, l.angle)}<h3>${l.planet} on the ${ANGLE_LABEL[l.angle]}</h3></div><p>${esc(l.blurb)}</p></div>`,
    )
    .join('')}

  <h2 class="section-title is-sub" style="margin-top:9mm">Lines at each location</h2>
  ${renderLinesTable(content.summaryCities)}
</main>

<main class="page page-break">
  <h2 class="section-title is-sub">Your cities on the map</h2>
  <p class="lede">Where each location sits, and the planetary lines running through it. Each line is drawn in the colour of its tag.</p>
  <div class="card map-card">${renderWorldMapSvg(content.summaryCities, content.planetaryLines)}</div>
  <div class="map-legend">${content.planetaryLines.map((l) => lineTag(l.planet, l.angle)).join('')}</div>
  ${
    citiesClustered(content.summaryCities)
      ? `<div class="tip" style="margin-top:5mm"><span class="k">Zoomed out</span>Your ${COUNT_WORDS[n] ?? n} cities sit close together, so their markers overlap at this scale. Each city page gives the distance to every line.</div>`
      : ''
  }
</main>

${content.cities.map((c, i) => renderCity(c, i, content.cities.length)).join('\n')}

<main class="page page-break">
  ${sectionHead({ title: 'Summary' })}
  ${content.summaryCities.map(renderSummaryCity).join('\n')}
  <p class="closing-italic">Let the astrology inform you.<br><i>Let your instincts decide.</i></p>
  <p class="center">These lines show where things tend to come easier. You still choose which doors to walk through.</p>

  <div class="reflect-box">
    <div class="reflect-box-label">Reflect</div>
    <p>Before you decide anything: which of these places pulled at something in you that you weren't expecting, and what do you think that's actually pointing toward?</p>
  </div>
</main>

${renderNextSteps(content.cities)}

${renderClosing({ reflection: content.closingReflection, closingMessage: content.closingMessage })}

${renderBackCover(deeper)}

</body>
</html>`;
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

/**
 * Dusk garden tokens (design-system/tokens.css) in print units. The old
 * variable names (--gold, --cream, --hairline, --plum, --rose) are kept as
 * aliases because scripts/fulfil/kit.ts's injected pages still read them.
 * Fonts are embedded by assets.ts (REPORT_FONT_FACES token and
 * GLYPH_FONT_SRC); nothing here touches the network.
 */
export const CSS = `
/*REPORT_FONT_FACES*/
@font-face {
  font-family: 'Noto Sans Symbols';
  src: url(GLYPH_FONT_SRC) format('woff2');
  font-display: block;
}

:root {
  --paper: #F3EEE4; --paper-soft: #EAE3D6; --card: #FFFDF8; --line: #D9D1C2; --line-soft: #ECE5D8;
  --ink: #23263A; --ink-soft: #4A4D5E; --ink-muted: #6A6C78;
  --night: #23263A; --night-deep: #191B2A; --night-soft: #33364D; --night-text: #F3EEE4; --night-text-soft: #C9C6D3; --night-text-muted: #9C9AAE;
  --clay: #C7765A; --clay-deep: #9A4D33; --clay-soft: #E8B9A6; --clay-fill: #F6E4DB;
  --moon: #E8D9B5; --moon-deep: #8C6D35; --moon-ink: #7A5E2C; --moon-fill: #F5EEDC;
  --sage: #8FA58A; --sage-deep: #4E6450; --sage-soft: #C9D5C4; --sage-fill: #E6ECE2;
  --mist: #DCE3E8; --mist-deep: #4A5D6E; --mist-fill: #EEF2F4;
  --serif: 'Fraunces', 'Noto Sans Symbols', 'Noto Sans Symbols 2', Georgia, serif;
  --sans: 'Figtree', 'Noto Sans Symbols', 'Noto Sans Symbols 2', sans-serif;
  --sym: 'Noto Sans Symbols', 'Noto Sans Symbols 2', sans-serif;
  --shadow: 0 1px 2px rgba(35,38,58,.06), 0 10px 24px -14px rgba(35,38,58,.28);
  /* legacy aliases (scripts/fulfil/kit.ts) */
  --gold: var(--moon-deep); --gold-deep: var(--moon-ink); --gold-tint: var(--moon-fill); --cream: var(--card);
  --hairline: var(--line); --plum: var(--mist-deep); --rose: var(--clay-deep);
}
.tone-sun { --t-fill: var(--clay-fill); --t-ink: var(--clay-deep); --t-solid: var(--clay); }
.tone-moon { --t-fill: var(--moon-fill); --t-ink: var(--moon-ink); --t-solid: var(--moon); }
.tone-rising { --t-fill: var(--sage-fill); --t-ink: var(--sage-deep); --t-solid: var(--sage); }
.tone-mist { --t-fill: var(--mist-fill); --t-ink: var(--mist-deep); --t-solid: var(--mist); }

* { box-sizing: border-box; }
html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { margin: 0; font-family: var(--sans); font-size: 10.2pt; line-height: 1.65; color: var(--ink-soft); background: var(--paper); }
p { margin: 0 0 3.2mm; }
b, strong { color: var(--ink); font-weight: 600; }
em, i { font-style: italic; }
h1, h2, h3 { font-family: var(--serif); font-weight: 400; color: var(--ink); margin: 0; }

/* ---------- page flow ---------- */
.page, .city-section { display: block; padding-top: 1mm; }
.page-break { break-before: page; }
.toc-section { break-before: page; }

.eyebrow { font-family: var(--sans); font-size: 8pt; font-weight: 600; letter-spacing: .16em; text-transform: uppercase; color: var(--clay-deep); margin: 0 0 2.5mm; }
.part-eyebrow { font-size: 8pt; font-weight: 600; letter-spacing: .16em; text-transform: uppercase; color: var(--clay-deep); margin: 0 0 2.5mm; }
.k { font-family: var(--sans); font-size: 7.6pt; font-weight: 600; letter-spacing: .16em; text-transform: uppercase; color: var(--t-ink, var(--ink-muted)); margin: 0; }
.section-title { font-family: var(--serif); font-weight: 350; font-size: 30pt; line-height: 1.05; letter-spacing: -.01em; color: var(--ink); margin: 0 0 4mm; }
.section-title i { font-style: italic; color: var(--clay-deep); }
.sub-title, .section-title.is-sub { font-family: var(--serif); font-weight: 400; font-size: 18pt; line-height: 1.15; letter-spacing: 0; margin: 9mm 0 4mm; }
.section-title.is-sub { margin-top: 0; }
.sub-title.page-top { break-before: page; margin-top: 0; }
.page > .section-title:first-child, .page > .sub-title:first-child { margin-top: 0; }
main.page > h2.section-title + .card, main.page > h2.section-title + .placement-box { margin-top: 2mm; }
.lede { font-size: 11.5pt; line-height: 1.6; color: var(--ink-soft); }
.center { text-align: center; }
.orn { display: flex; align-items: center; gap: 4mm; color: var(--clay); margin: 1mm 0 7mm; }
.orn span { flex: 1; height: 1px; background: var(--line); }
.orn em { font-style: normal; font-family: var(--sym); font-size: 8pt; letter-spacing: .45em; padding-left: .45em; }

.card { background: var(--card); border-radius: 5mm; border: 1px solid var(--line-soft); padding: 5mm 6mm; margin-bottom: 5mm; break-inside: avoid; }
.grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 5mm; }
.grid3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 5mm; }
.grid2 > *, .grid3 > * { margin-bottom: 0; }
.leaf { border-radius: 9mm 2.5mm 9mm 2.5mm; background: var(--t-fill); color: var(--t-ink); display: flex; align-items: center; justify-content: center; font-family: var(--sym); }
.disc { display: inline-flex; align-items: center; justify-content: center; border-radius: 50%; font-family: var(--sym); flex: none; line-height: 1; }
.disc img { width: 66%; }
.mono { font-family: var(--sans); font-size: .62em; font-weight: 700; letter-spacing: .02em; }
.pill { font-size: 8.4pt; font-weight: 600; color: var(--mist-deep); background: var(--mist-fill); border-radius: 999px; padding: .6mm 2.6mm; white-space: nowrap; }
.sign-glyph { font-family: var(--sym); color: var(--ink-muted); }
.serif-note { margin: 1.5mm 0 0; font-family: var(--serif); font-size: 12pt; line-height: 1.5; color: var(--ink); }

/* line tags */
.tag { display: inline-flex; align-items: center; gap: 1.6mm; background: var(--card); border: 1px solid var(--line); border-radius: 999px; padding: 1mm 3mm 1mm 1.4mm; font-size: 8.6pt; font-weight: 600; color: var(--ink); white-space: nowrap; margin: 0 2mm 1.5mm 0; line-height: 1.2; vertical-align: middle; }
.tag .d { width: 5.2mm; height: 5.2mm; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; font-family: var(--sym); font-size: 8.5pt; color: var(--ink); }
.tag .a { color: var(--ink-muted); font-weight: 500; }
.tag-compact { padding-right: 2.2mm; }
.badge-row { margin: 0 0 3mm; }
.dot { display: inline-block; width: 3.2mm; height: 3.2mm; border-radius: 50%; }

/* tips and the two box types */
.tip, .glossary-box { background: var(--moon-fill); border-radius: 4mm; padding: 4mm 5mm; margin: 0 0 6mm; font-size: 9.6pt; break-inside: avoid; }
.tip .k, .glossary-title { display: block; margin-bottom: 1mm; color: var(--moon-ink); font-size: 7.6pt; font-weight: 600; letter-spacing: .16em; text-transform: uppercase; }
.glossary-box p { margin: 0; }
.what-to-do { background: var(--sage-fill); border-radius: 3.5mm; padding: 3mm 4mm; margin-top: 3mm; font-size: 9.6pt; break-inside: avoid; }
.what-to-do-label { font-size: 7.6pt; font-weight: 600; letter-spacing: .16em; text-transform: uppercase; color: var(--sage-deep); }
.what-to-do p { margin: 1mm 0 0; }
.reflect-box { background: var(--moon-fill); border-radius: 3.5mm; padding: 3mm 4mm; margin-top: 2.5mm; break-inside: avoid; }
.reflect-box-label { font-size: 7.6pt; font-weight: 600; letter-spacing: .16em; text-transform: uppercase; color: var(--moon-ink); }
.reflect-box p { font-family: var(--serif); font-style: italic; font-size: 11pt; line-height: 1.5; color: var(--ink); margin: 1mm 0 0; }
main.page > .reflect-box { margin-top: 5mm; padding: 4mm 5mm; }

/* ---------- covers ---------- */
.cover-page, .promo-page { page: cover; position: relative; width: 210mm; height: 297mm; overflow: hidden; background: linear-gradient(180deg, #23263A 0%, #2B2E45 55%, #3A3A55 100%); color: var(--night-text); }
.promo-page { break-before: page; }
.cover-page .st, .promo-page .st { position: absolute; font-family: var(--sym); color: var(--moon); }
.cv-logo { position: absolute; left: 20mm; top: 18mm; display: flex; align-items: center; gap: 3mm; font-family: var(--serif); font-size: 13pt; }
.cv-logo .lg { width: 12mm; height: 12mm; border-radius: 50%; background: var(--night-soft); display: flex; align-items: center; justify-content: center; overflow: hidden; }
.cv-logo img { width: 72%; }
.cv-orbit { position: absolute; border-radius: 50%; border: 1px dashed rgba(232,217,181,.35); }
.cv-orbit2 { position: absolute; border-radius: 50%; border: 1px solid rgba(143,165,138,.35); }
.cv-moon { position: absolute; border-radius: 50%; background: radial-gradient(circle at 38% 34%, #F8EFD8 0%, #E8D9B5 55%, #D8C394 100%); box-shadow: 0 0 0 14px rgba(232,217,181,.10), 0 0 70px rgba(232,217,181,.35); }
.cv-shade { position: absolute; border-radius: 50%; background: #262940; }
.cv-planet { position: absolute; border-radius: 50%; }
.cv-hill { position: absolute; left: -20mm; right: -20mm; bottom: -150mm; height: 240mm; border-radius: 50%; background: var(--paper); }
.cv-title { position: absolute; left: 20mm; right: 20mm; top: 150mm; }
.cv-title .eyebrow { color: var(--sage); }
.cover-title { font-family: var(--serif); font-size: 50pt; font-weight: 300; line-height: 1; color: var(--night-text); margin: 3mm 0; }
.cover-title i { color: var(--moon); }
.cv-for { font-size: 11pt; color: var(--night-text-soft); margin: 0; }
.cv-base { position: absolute; left: 20mm; right: 20mm; bottom: 14mm; display: flex; justify-content: space-between; align-items: flex-end; }
.cv-base .eyebrow { color: var(--ink-muted); margin: 0; }
.cv-motto { font-family: var(--serif); font-style: italic; font-size: 11pt; color: var(--ink-soft); }

.promo-page .deeper-box { position: absolute; left: 24mm; right: 24mm; top: 30mm; margin: 0; background: var(--night-soft); border-radius: 6mm; padding: 6mm 7mm; color: var(--night-text-soft); box-shadow: none; }
.promo-page .deeper-box .deeper-label { color: var(--moon); }
.promo-page .deeper-box strong, .promo-page .deeper-box b { color: var(--night-text); }
.ticket { position: absolute; left: 34mm; right: 34mm; top: 118mm; background: var(--card); border-radius: 6mm; padding: 9mm 9mm 8mm; text-align: center; color: var(--ink-soft); }
.promo-title { font-family: var(--serif); font-weight: 350; font-size: 24pt; line-height: 1.1; color: var(--ink); margin: 2mm 0 6mm; }
.promo-code { display: inline-block; font-family: var(--serif); font-size: 30pt; letter-spacing: .14em; color: var(--ink); background: var(--moon-fill); border: 1.5px dashed var(--moon-deep); border-radius: 999px; padding: 2mm 9mm 2.5mm; margin-bottom: 4mm; }
.promo-sub { font-family: var(--serif); font-size: 13pt; color: var(--ink); margin: 0; }
.perf { border-top: 1.5px dashed var(--line); margin: 6mm -9mm 5mm; }
.promo-url { font-size: 7.6pt; font-weight: 600; letter-spacing: .16em; text-transform: uppercase; color: var(--clay-deep); margin: 0; }
.promo-share { margin: 2mm 0 0; font-size: 9pt; }

/* ---------- contents ---------- */
.toc-row { display: flex; align-items: baseline; gap: 3mm; padding: 2.6mm 0; border-bottom: 1px solid var(--line-soft); }
.toc-title { font-family: var(--serif); font-size: 13pt; color: var(--ink); }
.toc-row.toc-indent { padding-left: 8mm; }
.toc-row.toc-indent .toc-title { font-family: var(--sans); font-size: 10pt; color: var(--ink-soft); }
.toc-pagenum { margin-left: auto; font-family: var(--serif); font-size: 11pt; color: var(--ink-muted); }
.toc-part { margin: 7mm 0 1mm; }
.toc-part ~ .toc-part { color: var(--sage-deep); }

/* ---------- introduction ---------- */
.client-info { background: var(--card); border-radius: 5mm; border: 1px solid var(--line-soft); padding: 5mm 6mm; margin-top: 9mm; display: grid; grid-template-columns: 1fr 34mm; gap: 6mm; align-items: center; break-inside: avoid; }
.client-info p { margin: 0 0 2.5mm; }
.details { display: grid; grid-template-columns: 34mm 1fr; row-gap: 2mm; font-size: 10pt; margin: 0; }
.details dt { font-size: 7.6pt; font-weight: 600; letter-spacing: .14em; text-transform: uppercase; color: var(--ink-muted); padding-top: .8mm; }
.details dd { margin: 0; color: var(--ink); font-weight: 500; }
.client-cat { height: 40mm; background: var(--night); align-items: flex-end; padding-bottom: 7mm; }

/* ---------- strongest themes ---------- */
.theme-highlight-card { padding: 4mm; }
.theme-leaf { height: 22mm; font-size: 18pt; margin-bottom: 4mm; }
.theme-city { font-family: var(--serif); font-size: 16pt; color: var(--ink); line-height: 1.15; margin: .5mm 0 2.5mm; }
.theme-highlight-card p { margin: 1.5mm 0 0; font-size: 9.6pt; }

/* ---------- birth chart ---------- */
.chartrow { display: grid; grid-template-columns: 100mm 1fr; gap: 7mm; align-items: center; break-inside: avoid; }
.chart-wheel-wrap svg { width: 100%; display: block; }
.big-three-card { background: var(--card); border-radius: 5mm; border: 1px solid var(--line-soft); padding: 3.5mm 5mm; margin-bottom: 4mm; display: grid; grid-template-columns: 11mm 1fr; gap: 0 3mm; align-items: center; break-inside: avoid; }
.big-three-label { font-size: 7.6pt; font-weight: 600; letter-spacing: .16em; text-transform: uppercase; color: var(--t-ink); }
.big-three-sign { font-family: var(--serif); font-size: 15pt; color: var(--ink); line-height: 1.1; }
.big-three-sign .sign-glyph { color: var(--ink); }
.big-three-degree { font-size: 8.6pt; color: var(--ink-muted); }
.big-three-card p { grid-column: 1 / -1; margin: 2mm 0 0; font-size: 9.4pt; }
.big-three-row .big-three-card { margin-bottom: 0; }
.wheel-centred { width: 115mm; margin: 0 auto 6mm; }
.big-three-stack .big-three-card { grid-template-columns: 11mm 42mm 1fr; align-items: start; }
.big-three-stack .big-three-card p { grid-column: 3; margin: 0; }
.natal-table { width: 100%; border-collapse: collapse; font-size: 10pt; }
.natal-table th { font-size: 7.6pt; font-weight: 600; letter-spacing: .14em; text-transform: uppercase; color: var(--ink-muted); text-align: left; padding: 0 2mm 2mm; border-bottom: 1px solid var(--line); }
.natal-table td { padding: 2.2mm 2mm; border-bottom: 1px solid var(--line-soft); color: var(--ink); }
.natal-table tr { break-inside: avoid; }
.natal-planet { font-weight: 600; }
.natal-table .deg { font-family: var(--serif); font-size: 11pt; }
.angles-row { margin-top: 7mm; }
.angle-card { background: var(--card); border-radius: 5mm; border: 1px solid var(--line-soft); padding: 5mm 6mm; }
.angle-card-value { font-family: var(--serif); font-size: 16pt; color: var(--ink); }
.angle-card-value .sign-glyph { color: var(--t-ink); font-size: 13pt; }

/* placement cards (city pages, natal domains, chart shows) */
.placement-box { background: var(--card); border-radius: 5mm; border: 1px solid var(--line-soft); padding: 5mm 6mm; margin-bottom: 5mm; break-inside: avoid; }
.placement-box h3 { font-family: var(--serif); font-size: 14.5pt; line-height: 1.2; color: var(--ink); margin: 0 0 2mm; }
.placement-box > p { margin: 0; }
.pb-head { display: flex; align-items: center; gap: 1mm; margin-bottom: 2mm; }
.pb-head .tag { margin-bottom: 0; }
.pb-head h3 { margin: 0 0 0 1mm; flex: 1; }
.pb-theme { color: var(--ink-muted); margin: -1mm 0 2mm; }
.pl-line p { margin: 0; }
.placement-box.pc { display: grid; grid-template-columns: 10mm 1fr auto; gap: 0 4mm; align-items: start; padding: 3.2mm 5mm; margin-bottom: 3.6mm; }
.placement-box.pc h3 { font-size: 13pt; margin: .6mm 0 1mm; }
.placement-box.pc p { margin: 0; }
.angle-tag { margin-left: auto; }

/* ---------- astrocartography ---------- */
.angle-ref { padding: 4.5mm 5mm; }
.angle-ref .ab { display: flex; align-items: baseline; gap: 3mm; margin-bottom: 1mm; }
.angle-ref .ab b { font-family: var(--serif); font-weight: 400; font-size: 22pt; line-height: 1; color: var(--t-ink); }
.angle-ref .k { color: var(--ink-muted); }
.angle-ref p { margin: 0; }
.lines-table { width: 100%; border-collapse: collapse; font-size: 10pt; }
.lines-table th { font-weight: 600; text-align: center; padding: 0 2mm 2mm; border-bottom: 1px solid var(--line); }
.lines-table th .tag { margin: 0; }
.lines-table th.loc-col, .lines-table td.loc-col { text-align: left; }
.lines-table td { padding: 2.8mm 2mm; border-bottom: 1px solid var(--line-soft); text-align: center; font-family: var(--serif); font-size: 12pt; color: var(--ink); }
.table-note { margin-top: 2.5mm; font-size: 8.6pt; color: var(--ink-muted); }
.map-card { padding: 3mm; }
.map-card svg { border-radius: 3.5mm; }
.map-legend { margin-top: 1mm; }

/* ---------- cities ---------- */
.cityhead { position: relative; margin-bottom: 4mm; padding-right: 44mm; }
.cityhead + .badge-row { padding-right: 44mm; min-height: 9mm; }
.city-name { font-family: var(--serif); font-weight: 350; font-size: 30pt; line-height: 1.05; letter-spacing: -.01em; color: var(--ink); margin: 0 0 2mm; }
.city-nickname { font-family: var(--serif); font-style: italic; font-size: 13pt; color: var(--t-ink); margin: 0; }
.cityleaf { position: absolute; right: 0; top: 0; width: 34mm; height: 40mm; font-size: 22pt; }
.city-intro { margin: 0 0 5mm; }
.softer-influences { margin: 6mm 0; break-inside: avoid; }
.softer-label, .combined-label, .rc-label, .practical-note-label, .deeper-label, .about-label { font-size: 7.6pt; font-weight: 600; letter-spacing: .16em; text-transform: uppercase; color: var(--sage-deep); margin-bottom: 1.5mm; }
.softer-intro { font-size: 9.4pt; font-style: italic; color: var(--ink-muted); }
.softer-line { font-size: 9.6pt; margin-bottom: 3mm; }
.softer-line .mi, .mi { font-size: 8.4pt; color: var(--ink-muted); font-weight: 500; }
.rc-row { display: grid; grid-template-columns: 1fr 1fr; gap: 5mm; margin: 6mm 0; break-inside: avoid; }
.rc-box { background: var(--t-fill, var(--card)); border-radius: 4mm; padding: 4mm 5mm; }
.rc-box .rc-label { color: var(--t-ink, var(--sage-deep)); }
.rc-box p { margin: 0 0 1.5mm; font-size: 9.6pt; }
.rc-box p:last-child { margin-bottom: 0; }
.combined-energy { margin: 6mm 0 4mm; break-inside: avoid; }
.combined-energy p:last-child { margin-bottom: 0; }
.bottom-line { background: var(--night); color: var(--night-text-soft); border-radius: 5mm; padding: 5mm 6mm; margin-top: 4mm; break-inside: avoid; }
.bottom-line .k { color: var(--moon); }
.bottom-line .v { font-family: var(--serif); font-size: 15pt; line-height: 1.3; color: var(--night-text); margin-top: 1.5mm; }
.practical-note { margin-top: 5mm; break-inside: avoid; }
.practical-note p { font-size: 9.6pt; font-style: italic; color: var(--ink-muted); margin: 0; }

/* ---------- summary ---------- */
.summary-city { background: var(--card); border-radius: 5mm; border: 1px solid var(--line-soft); padding: 5mm 6mm; margin-bottom: 5mm; display: grid; grid-template-columns: 14mm 1fr; gap: 4mm; align-items: start; break-inside: avoid; }
.summary-leaf { height: 17mm; font-size: 12pt; }
.summary-head { display: flex; justify-content: space-between; align-items: baseline; gap: 3mm; flex-wrap: wrap; }
.summary-head strong { font-family: var(--serif); font-weight: 400; font-size: 15pt; color: var(--ink); }
.summary-head .tag { margin-bottom: 1mm; }
.summary-nickname { font-family: var(--serif); font-style: italic; color: var(--t-ink); font-size: 11pt; margin: 0; }
.summary-city p:last-child { margin: 1mm 0 0; }
.closing-italic { font-family: var(--serif); font-weight: 300; font-size: 19pt; line-height: 1.3; text-align: center; color: var(--ink); margin: 8mm 6mm 5mm; }
.closing-italic i { color: var(--clay-deep); }

/* ---------- keep closing pieces with what they close ----------
   A bottom-line card, the end of a table or the "go deeper" box alone on a
   page read as leftovers (Ashleigh's own sample, 2026-12-08). Ask Chrome to
   carry the previous block over with them instead. */
.bottom-line, .deeper-box, .closing-italic { break-before: avoid; }
.lines-table tr, .lines-table thead { break-inside: avoid; }
.lines-table { break-inside: avoid; }
/* A heading never ends a page; it goes with the block it introduces. */
h2, h3, .sub-title, .section-title, .orn, .eyebrow { break-after: avoid; }

/* ---------- the short version ---------- */
.short-version .answers p { margin: 0 0 3mm; }
.short-version .answers p:not(.lede) { font-size: 10.6pt; color: var(--ink); }
.rank-table { width: 100%; border-collapse: collapse; font-size: 10pt; margin-top: 1mm; }
.rank-table th { font-size: 7.6pt; font-weight: 600; letter-spacing: .14em; text-transform: uppercase; color: var(--ink-muted); text-align: left; padding: 0 2mm 2mm; border-bottom: 1px solid var(--line); }
.rank-table td { padding: 2.6mm 2mm; border-bottom: 1px solid var(--line-soft); vertical-align: middle; }
.rank-table tr { break-inside: avoid; }
.rank-table .rank { font-family: var(--serif); font-size: 14pt; color: var(--clay-deep); width: 8mm; }
.rank-table .loc-col { font-family: var(--serif); font-size: 12pt; color: var(--ink); }
.rank-table .tag { margin: 0 2mm 0 0; }
.rank-table .why { color: var(--ink-soft); font-size: 9.4pt; }
.tip.honest { margin-top: 6mm; }
.tip.honest p { margin: 0 0 2mm; }
.tip.honest p:last-child { margin: 0; }
.pb-head .mi { margin-left: auto; white-space: nowrap; }

/* ---------- your next 30 days ---------- */
/* The Day 30 check-in sits inside the Week 4 card, so it can't be stranded alone on a page. */
.weeks { list-style: none; margin: 2mm 0 0; padding: 0; display: grid; gap: 3.5mm; }
.week { background: var(--card); border-radius: 5mm; border: 1px solid var(--line-soft); padding: 4mm 5.5mm; display: grid; grid-template-columns: 22mm 1fr; gap: 0 5mm; align-items: start; break-inside: avoid; }
.week .wk { display: inline-flex; align-items: center; justify-content: center; height: 9mm; border-radius: 999px; background: var(--t-fill); color: var(--t-ink); font-size: 7.6pt; font-weight: 600; letter-spacing: .14em; text-transform: uppercase; }
.week h3 { font-family: var(--serif); font-size: 14.5pt; line-height: 1.2; color: var(--ink); margin: 1mm 0 1.5mm; }
.week p { margin: 0; }
.week p + p { margin-top: 1.5mm; }
.try-list { margin: 2mm 0 0; padding-left: 4.5mm; display: grid; gap: 1.5mm; font-size: 9.4pt; }
.week .try-cities { color: var(--ink-soft); }
.week .try-list + p { margin-top: 2mm; }
.week .reflect-box { margin-top: 3mm; }
.try-list li::marker { color: var(--t-ink); }

/* deeper box on paper (natal takeaways) */
.deeper-box { background: var(--mist-fill); border-radius: 5mm; padding: 5mm 6mm; margin-top: 6mm; break-inside: avoid; }
.deeper-box .deeper-label { color: var(--mist-deep); }
.deeper-box p { margin: 1mm 0 0; }

/* ---------- closing ---------- */
.if-i-were-you { display: flex; gap: 7mm; align-items: flex-end; margin-top: 4mm; break-inside: avoid; }
.iiwy-cat { padding-bottom: 3mm; flex: none; }
.bubble { position: relative; background: var(--card); border-radius: 5mm; border: 1px solid var(--line-soft); padding: 5mm 6mm; flex: 1; }
.bubble::before { content: ""; position: absolute; left: -2.4mm; bottom: 9mm; width: 5mm; height: 5mm; background: var(--card); transform: rotate(45deg); }
.bubble .k { color: var(--moon-ink); }
.if-i-were-you-label { font-family: var(--serif); font-size: 17pt; color: var(--ink); margin: 1mm 0 2mm; }
.bubble p:last-child { font-family: var(--serif); font-size: 11.5pt; line-height: 1.55; color: var(--ink); margin: 0; }
.signoff { text-align: center; margin: 8mm 0 9mm; }
.closing-message { font-family: var(--serif); font-style: italic; font-size: 12pt; color: var(--ink-soft); max-width: 135mm; margin: 0 auto 4mm; }
.signature-text { font-size: 9pt; color: var(--ink-muted); margin: 0; }
.signature-name { font-family: var(--serif); font-size: 13pt; color: var(--ink); margin: 0; }
.about-box { background: var(--card); border-radius: 5mm; border: 1px solid var(--line-soft); padding: 5mm 6mm; display: grid; grid-template-columns: 24mm 1fr; gap: 5mm; align-items: start; break-inside: avoid; }
.about-logo { width: 24mm; height: 24mm; background: var(--night); }
.about-box p:last-child { margin: 0; }
`;
