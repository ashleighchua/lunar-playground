/**
 * Natal Chart Reading — standalone HTML template.
 *
 * A document in its own right, not a variant of render/template.ts's
 * relocation report — no astrocartography framing, no cities, no planetary
 * lines. Reuses `CSS`, `esc`, `renderBirthChartOverview`, and
 * `renderChartShowsCards` from template.ts rather than duplicating them
 * (deliberately NOT `renderNatalChart`'s composed bridge-to-astrocartography
 * ordering, which doesn't fit this document). pdf.ts's shared two-pass
 * renderer prints this to PDF.
 *
 * Content is organized into the same 9 life-domain categories the free
 * interactive chart tool defines in src/lib/sectionConfig.ts (Operating
 * System = "Your Birth Chart" below, Core Drives, Decision Making,
 * Emotional Pattern, Rest & Recharge, Relationship Blueprint, Work &
 * Impact, Shadow & Growth, Practical Takeaways) — see the natal-chart-
 * automation plan for why: that content was real and well-written but
 * never actually delivered to a paying customer, and this reading now
 * delivers an AI-generated, full-chart-grounded (sign AND house) version of
 * it instead of the free tool's sign-only static lookup tables.
 */
import {
  CSS, esc, pageCss, renderCover, renderBackCover, renderClientDetails, renderClosing, renderTocPage,
  renderBirthChartOverview, renderChartShowsCards, PLANET_SYMBOL, type NatalChart, type Planet, type TocEntry,
} from './template';
import { getSectionConfig } from '../../sectionConfig';

/** Shared shape for every domain section below — see generateLifeAreaInsight.ts. */
export interface DomainInsightCard {
  planet: Planet;
  sign: string;
  house: number;
  pattern: string;
  watchFor: string;
  practice: string;
  reflect: string;
}

export interface PracticalTakeaways {
  keyInsight: string;
  leanInto: string[];
  watchFor: string[];
  reframe: string;
  tryThis: string;
  notice: string;
  reflect: string;
}

export interface NatalReportContent {
  client: string;
  monthYear: string;
  birth: { dateLabel: string; timeLabel: string; placeLabel: string };
  natalChart: NatalChart;
  coreDrives: DomainInsightCard[];
  decisionMaking: DomainInsightCard;
  emotionalPattern: DomainInsightCard;
  restRecharge: DomainInsightCard;
  relationshipBlueprint: DomainInsightCard;
  workImpact: DomainInsightCard;
  shadowGrowth: DomainInsightCard;
  practicalTakeaways: PracticalTakeaways;
  toc?: TocEntry[]; // omitted on the first (measurement) render pass
  closingMessage: string;
}

function sectionTitle(id: string, fallback: string): string {
  return getSectionConfig(id)?.title ?? fallback;
}

function sectionSubtitle(id: string): string {
  return getSectionConfig(id)?.subtitle ?? '';
}

/**
 * Titles used both as ToC entries and as the exact search strings pdf.ts's
 * page-number lookup searches for — keep identical to the actual heading
 * text rendered below, or the lookup will silently miss. Pulled from
 * sectionConfig.ts (the single source of truth also used to render each
 * section's heading below) so the two can't drift out of sync.
 */
export function buildNatalTocEntries(chart?: NatalChart): TocEntry[] {
  const hasChartShows = chart ? chart.planets.some((p) => p.description) : true;
  return [
    { title: 'Introduction', page: null },
    { title: 'Your birth chart', page: null },
    { title: sectionTitle('core-drives', 'Your Core Drives'), page: null },
    { title: sectionTitle('decision-making', 'Decision Making'), page: null },
    { title: sectionTitle('emotional-pattern', 'Emotional Pattern'), page: null },
    { title: sectionTitle('rest-recharge', 'Rest & Recharge'), page: null },
    { title: sectionTitle('relationship-blueprint', 'Relationship Blueprint'), page: null },
    { title: sectionTitle('work-style', 'Work & Impact'), page: null },
    { title: sectionTitle('shadow-growth', 'Shadow & Growth'), page: null },
    // Only Uranus/Neptune/Pluto carry descriptions here; renderChartShowsCards renders nothing without them.
    ...(hasChartShows ? [{ title: 'What your chart shows', page: null, indent: true }] : []),
    { title: sectionTitle('takeaways', 'Practical Takeaways'), page: null },
    { title: 'Your next 30 days', page: null },
  ];
}

/** Planet glyph on a sage disc + "Mars in Aries" + house pill: the card head every domain section opens with. */
function cardHead(card: DomainInsightCard): string {
  const glyph = card.planet === 'Jupiter' ? '<span class="mono">JU</span>' : `${PLANET_SYMBOL[card.planet]}&#xFE0E;`;
  return `<div class="pb-head"><span class="disc" style="width:9mm;height:9mm;background:var(--t-fill);color:var(--t-ink);font-size:11pt">${glyph}</span><h3>${esc(card.planet)} in ${esc(card.sign)}</h3><span class="pill">House ${card.house}</span></div>`;
}

function sectionHead(sectionId: string, fallback: string): string {
  return `<p class="eyebrow">${esc(sectionSubtitle(sectionId))}</p>
  <h2 class="section-title">${esc(sectionTitle(sectionId, fallback))}</h2>
  <div class="orn" role="presentation"><span></span><em>✧ ☽ ✧</em><span></span></div>`;
}

function renderDomainSection(sectionId: string, fallbackTitle: string, card: DomainInsightCard): string {
  return `
<main class="page page-break">
  ${sectionHead(sectionId, fallbackTitle)}

  <div class="placement-box tone-rising">
    ${cardHead(card)}
    <p>${esc(card.pattern)}</p>
  </div>

  <div class="glossary-box">
    <div class="glossary-title">Watch for</div>
    <p>${esc(card.watchFor)}</p>
  </div>

  <div class="what-to-do">
    <div class="what-to-do-label">In practice</div>
    <p>${esc(card.practice)}</p>
  </div>

  <div class="reflect-box">
    <div class="reflect-box-label">Reflect</div>
    <p>${esc(card.reflect)}</p>
  </div>
</main>`;
}

function renderCoreDrives(cards: DomainInsightCard[]): string {
  const tones = ['sun', 'moon', 'rising'];
  return `
<main class="page page-break">
  ${sectionHead('core-drives', 'Your Core Drives')}

  ${cards
    .map(
      (c, i) => `<div class="placement-box tone-${tones[i % tones.length]}">
      ${cardHead(c)}
      <p>${esc(c.pattern)}</p>
      <p class="watch-note"><strong>Watch for:</strong> ${esc(c.watchFor)}</p>
      <div class="what-to-do">
        <div class="what-to-do-label">In practice</div>
        <p>${esc(c.practice)}</p>
      </div>
      <div class="reflect-box">
        <div class="reflect-box-label">Reflect</div>
        <p>${esc(c.reflect)}</p>
      </div>
    </div>`,
    )
    .join('')}
</main>`;
}

function renderPracticalTakeaways(t: PracticalTakeaways): string {
  return `
<main class="page page-break">
  ${sectionHead('takeaways', 'Practical Takeaways')}

  <div class="glossary-box">
    <div class="glossary-title">Key insight</div>
    <p>${esc(t.keyInsight)}</p>
  </div>

  <div class="rc-row">
    <div class="rc-box tone-rising">
      <div class="rc-label">Lean into</div>
      ${t.leanInto.map((item) => `<p>&middot; ${esc(item)}</p>`).join('')}
    </div>
    <div class="rc-box tone-sun">
      <div class="rc-label">Watch for</div>
      ${t.watchFor.map((item) => `<p>&middot; ${esc(item)}</p>`).join('')}
    </div>
  </div>

  <div class="combined-energy">
    <div class="combined-label">One practical reframe</div>
    <p>${esc(t.reframe)}</p>
  </div>

  <div class="what-to-do">
    <div class="what-to-do-label">This week</div>
    <p><strong>Try:</strong> ${esc(t.tryThis)}</p>
    <p><strong>Notice:</strong> ${esc(t.notice)}</p>
  </div>

  <div class="reflect-box">
    <div class="reflect-box-label">Reflect</div>
    <p>${esc(t.reflect)}</p>
  </div>

  <p class="closing-italic">Let the astrology inform you.<br><i>Let your instincts decide.</i></p>

  <div class="deeper-box">
    <div class="deeper-label">Want to go deeper?</div>
    <p>A <strong>Relocation Report</strong> maps this exact chart across the globe, revealing which cities amplify your career, your relationships, and your growth. If you're weighing a move, it shows you where these same placements come alive most strongly.</p>
  </div>
</main>`;
}

/**
 * "Your next 30 days": a month of small experiments, one life area a week.
 * Every step is a `practice` line the reading already contains (each one
 * passed the grounding check in generateLifeAreaInsight), set in a fixed
 * order with hand-written week names. No new LLM call, no new placement
 * claims.
 */
function renderNextSteps(c: NatalReportContent): string {
  const step = (label: string, text: string) => `<p><strong>${esc(label)}:</strong> ${esc(text)}</p>`;
  const weeks: { tone: string; title: string; body: string }[] = [
    { tone: 'sun', title: 'Start small', body: step('Try', c.practicalTakeaways.tryThis) + step('Notice', c.practicalTakeaways.notice) },
    { tone: 'moon', title: 'How you decide', body: `<p>${esc(c.decisionMaking.practice)}</p>` },
    { tone: 'rising', title: 'How you recharge and connect', body: step('Rest', c.restRecharge.practice) + step('Relationships', c.relationshipBlueprint.practice) },
    { tone: 'mist', title: 'Work, and your growth edge', body: step('Work', c.workImpact.practice) + step('Growth', c.shadowGrowth.practice) },
  ];
  return `
<main class="page page-break next-steps">
  <p class="eyebrow">Turning it into something</p>
  <h2 class="section-title">Your next 30 <i>days</i></h2>
  <div class="orn" role="presentation"><span></span><em>✧ ☽ ✧</em><span></span></div>
  <p class="lede">Knowing your patterns is the easy part. Here's a month of small experiments to find out which ones you want to keep, and which you're ready to change.</p>

  <ol class="weeks">
    ${weeks
      .map(
        (w, i) => `<li class="week tone-${w.tone}">
      <span class="wk">Week ${i + 1}</span>
      <div><h3>${esc(w.title)}</h3>${w.body}</div>
    </li>`,
      )
      .join('')}
  </ol>

  <div class="reflect-box">
    <div class="reflect-box-label">Day 30 check-in</div>
    <p>What did you actually try? What felt like you, and what felt forced? Pick one pattern to keep working on next month.</p>
  </div>
</main>`;
}

export function renderNatalReportHtml(content: NatalReportContent): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>Natal Chart Reading | The Lunar Playground</title>
<style>
${CSS}
${pageCss(`Natal Chart Reading · ${content.client}`)}
.watch-note { font-size: 9.4pt; font-style: italic; color: var(--ink-muted); margin: 3mm 0 0; }
.watch-note strong { font-style: normal; }
</style>
</head>
<body>

${renderCover({
  eyebrow: `Birth chart reading · ${content.monthYear}`,
  titleHtml: 'Natal Chart <i>Reading</i>',
  forLine: `Prepared for ${content.client}`,
})}

${content.toc ? renderTocPage(content.toc) : ''}

<main class="page page-break">
  <p class="eyebrow">Welcome</p>
  <h2 class="section-title">Introduction</h2>
  <div class="orn" role="presentation"><span></span><em>✧ ☽ ✧</em><span></span></div>
  <p class="lede intro-lead">Thank you for your request and welcome to <em>The Lunar Playground</em>. This is your Natal Chart Reading, a look at who you are according to the exact placement of the sky at the moment you were born: your core drives, your emotional instincts, and the patterns that shape how you move through the world.</p>
  <!-- Used to say "Swiss Ephemeris"; the engine is astronomy-engine (src/lib/ephemeris.ts). Keep this claim true. -->
  <p>Your placements are calculated with research-grade astronomy software, and every line is checked against your real chart before it reaches you.</p>
  ${renderClientDetails([
    ['Client', content.client],
    ['Date of birth', content.birth.dateLabel],
    ['Time', content.birth.timeLabel],
    ['Place of birth', content.birth.placeLabel],
  ])}
</main>

${renderBirthChartOverview(content.natalChart, { eyebrow: 'Your blueprint' })}

${renderCoreDrives(content.coreDrives)}

${renderDomainSection('decision-making', 'Decision Making', content.decisionMaking)}

${renderDomainSection('emotional-pattern', 'Emotional Pattern', content.emotionalPattern)}

${renderDomainSection('rest-recharge', 'Rest & Recharge', content.restRecharge)}

${renderDomainSection('relationship-blueprint', 'Relationship Blueprint', content.relationshipBlueprint)}

${renderDomainSection('work-style', 'Work & Impact', content.workImpact)}

${renderDomainSection('shadow-growth', 'Shadow & Growth', content.shadowGrowth)}

${renderChartShowsCards(content.natalChart)}

${renderPracticalTakeaways(content.practicalTakeaways)}

${renderNextSteps(content)}

${renderClosing({ closingMessage: content.closingMessage })}

${renderBackCover()}

</body>
</html>`;
}
