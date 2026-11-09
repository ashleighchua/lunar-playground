/**
 * Shared building blocks for an order's hand-written pages (content.ts):
 * styles, the signature, bonus tag, fact rows, hand notes and the line-atlas
 * table. Lifted from the 2026-10/11 Fiverr orders so every order looks the
 * same without copying ~70 lines of CSS into each folder.
 */
import type { Analysis } from './analyze';

export const premiumCss = `
<style>
@import url('https://fonts.googleapis.com/css2?family=Caveat:wght@400;600&family=Homemade+Apple&display=swap');
.note p { margin-bottom: 9px; }
.note h3 { font-size: 13pt; font-weight: 500; color: var(--ink); margin: 16px 0 6px; }
.honest { border-left: 3px solid var(--gold); background: var(--cream); padding: 12px 18px; margin: 12px 0; page-break-inside: avoid; }
.honest-label { font-family: 'Inter', sans-serif; font-size: 8pt; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; color: var(--gold-deep); margin-bottom: 4px; }
.honest p { margin: 0; font-size: 10.3pt; }
.fact-row { display: flex; gap: 14px; padding: 9px 0; border-bottom: 1px solid var(--hairline); page-break-inside: avoid; }
.fact-glyph { font-family: 'Noto Sans Symbols', serif; font-size: 19pt; width: 34px; flex: none; text-align: center; line-height: 1.2; }
.fact-glyph.abbr { font-family: 'Inter', sans-serif; font-size: 10pt; font-weight: 700; padding-top: 6px; }
.fact-body h4 { font-family: 'Inter', sans-serif; font-size: 9.5pt; font-weight: 700; color: var(--ink); margin-bottom: 2px; }
.fact-body .fact-sub { font-size: 8.5pt; color: #888; margin-bottom: 4px; }
.fact-body p { font-size: 9.8pt; color: #333; margin: 0; }
.places-table { width: 100%; border-collapse: collapse; margin: 12px 0 18px; font-size: 9pt; }
.places-table th { font-family: 'Inter', sans-serif; font-size: 7.5pt; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; color: #888; text-align: left; padding: 6px 7px; border-bottom: 1px solid var(--gold); }
.places-table td { padding: 6px 7px; border-bottom: 1px solid #eee; vertical-align: top; }
.places-table tr { page-break-inside: avoid; }
.places-table td.pl { font-weight: 600; color: var(--ink); white-space: nowrap; }
.places-table td.dist { color: #666; font-size: 8.6pt; }
.places-table td.rank { font-family: 'Playfair Display', serif; font-size: 15pt; color: var(--gold-deep); width: 26px; }
.handnote { font-family: 'Caveat', cursive; font-size: 15.5pt; line-height: 1.32; color: #2f3a5a; background: #fbf7ee; border: 1px solid #eadfc6; border-radius: 3px; padding: 14px 20px 12px; margin: 18px 4px 6px; transform: rotate(-0.4deg); page-break-inside: avoid; box-shadow: 0 1px 0 #efe6d2; }
.handnote-label { font-family: 'Caveat', cursive; font-weight: 600; font-size: 17pt; color: #8a6a2a; margin-bottom: 2px; }
.handnote p { margin: 0 0 6px; }
.script-sig { font-family: 'Homemade Apple', cursive; font-size: 17pt; color: #2f3a5a; margin: 14px 0 0; }
.layout-list { margin: 8px 0 0 0; padding: 0; list-style: none; }
.layout-list li { font-size: 10pt; padding: 5px 0; border-bottom: 1px solid var(--hairline); }
.layout-list li strong { font-family: 'Inter', sans-serif; font-size: 8.5pt; letter-spacing: .8px; text-transform: uppercase; color: var(--gold-deep); margin-right: 8px; }
.reloc-angles { display: flex; gap: 14px; margin: 10px 0 14px; }
.reloc-angles > div { flex: 1; border: 1px solid var(--hairline); padding: 10px 14px; background: var(--cream); }
.reloc-angles .lab { font-family: 'Inter', sans-serif; font-size: 7.5pt; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; color: #888; }
.reloc-angles .val { font-family: 'Playfair Display', serif; font-size: 14pt; color: var(--ink); }
.reloc-angles .was { font-size: 8.5pt; color: #888; }
.moved { color: var(--gold-deep); font-weight: 600; }
.test-step { display: flex; gap: 14px; padding: 10px 0; border-bottom: 1px solid var(--hairline); page-break-inside: avoid; }
.test-num { font-family: 'Playfair Display', serif; font-size: 20pt; color: var(--gold-deep); width: 28px; flex: none; line-height: 1; }
.test-step h4 { font-family: 'Inter', sans-serif; font-size: 9.5pt; font-weight: 700; color: var(--ink); margin-bottom: 3px; }
.test-step p { font-size: 9.8pt; margin: 0; color: #333; }
.letter p { font-size: 10.2pt; line-height: 1.55; margin-bottom: 7px; }
.letter h3 { margin: 12px 0 4px; }
.letter .layout-list li { padding: 3px 0; font-size: 9.6pt; }
.letter .script-sig { margin-top: 8px; }
.toc-list { margin-top: 14px; }
.toc-row { padding-top: 2px !important; padding-bottom: 2px !important; }
.toc-title, .toc-pagenum { font-size: 9.5pt !important; }
</style>`;
export const extraCss = `
<style>
.bonus-tag { display: inline-block; font-family: 'Inter', sans-serif; font-size: 7.5pt; font-weight: 700; letter-spacing: 1.2px; text-transform: uppercase; color: #fff; background: var(--gold-deep); padding: 3px 9px; border-radius: 2px; margin-bottom: 8px; }
.affirm { font-family: 'Playfair Display', serif; font-style: italic; font-size: 12.5pt; color: var(--ink); padding: 10px 0 10px 18px; border-left: 2px solid var(--gold); margin: 10px 0; page-break-inside: avoid; }
.affirm small { display: block; font-family: 'Inter', sans-serif; font-style: normal; font-size: 7.8pt; letter-spacing: .6px; color: #999; margin-top: 3px; text-transform: uppercase; }
.prompt-group h3 { margin-top: 14px; }
.prompt-group ol { margin: 4px 0 0 18px; padding: 0; }
.prompt-group li { font-size: 10pt; padding: 4px 0; line-height: 1.5; }
.compact .fact-row { padding: 6px 0; }
.compact .fact-body p { font-size: 9.3pt; line-height: 1.45; }
.compact .test-step { padding: 6px 0; }
.compact .test-step p { font-size: 9.3pt; }
.compact .places-table td { padding: 4px 7px; }
.write-lines { border-bottom: 1px solid #e6e0d2; height: 22px; }
.tight .places-table td { padding: 4px 7px; }
.tight .places-table { margin: 8px 0 12px; }
.tight .intro-lead { margin-bottom: 6px; }
</style>`;

export const SIG = `<p class="script-sig">Ashleigh</p>`;
export const BONUS = `<span class="bonus-tag">Bonus page</span>`;

/** One glyph + title + subtitle + paragraph row (love blueprint, love lines). */
export function row(glyph: string, color: string, title: string, sub: string, body: string, abbr = false): string {
  return `<div class="fact-row"><div class="fact-glyph${abbr ? ' abbr' : ''}" style="color:${color}">${glyph}</div><div class="fact-body"><h4>${title}</h4><div class="fact-sub">${sub}</div><p>${body}</p></div></div>`;
}

/** Hand-written-looking "My take" note appended to a city section. */
export function handNote(body: string): string {
  return `<div class="handnote"><div class="handnote-label">My take ~</div>${body}</div>`;
}

export const GLYPH: Record<string, string> = { Sun: '☉', Moon: '☽', Mercury: '☿', Venus: '♀', Mars: '♂', Jupiter: '♃', Saturn: '♄', Uranus: '♅', Neptune: '♆', Pluto: '♇' };
export const COLOR: Record<string, string> = { Sun: '#B08D3E', Moon: '#8CA0B3', Mercury: '#7A8C5A', Venus: '#A85D74', Mars: '#B5523B', Jupiter: '#8A6A2A', Saturn: '#6B6B6B', Uranus: '#3F9E96', Neptune: '#6A5AC4', Pluto: '#5A3E5A' };

/** Short "what it brings" text per line for the atlas; edit per client if a line matters to their question. */
export const LINE_MEANING: Record<string, string> = {
  'Sun AC': 'Feeling fully yourself. Confidence and renewal.', 'Sun DC': 'Strong partners who bring you out.', 'Sun MC': 'Recognition and visibility.', 'Sun IC': 'Building a strong home base.',
  'Moon AC': 'Emotional openness. People feel close to you fast.', 'Moon DC': 'Partners who feel like home.', 'Moon MC': 'A public life you feel good about.', 'Moon IC': 'Feeling at home, emotionally settled.',
  'Mercury AC': 'Quick, curious, talkative.', 'Mercury DC': 'Partners you can really talk to.', 'Mercury MC': 'Known for your ideas and words.', 'Mercury IC': 'A busy, talkative home.',
  'Venus AC': 'Charm. You come across as magnetic and easy to love.', 'Venus DC': 'Your classic romance line. Being chosen and adored.', 'Venus MC': 'Liked and admired in public. Love and work overlap.', 'Venus IC': 'A beautiful, peaceful home life.',
  'Mars AC': 'Energy and courage, a shorter fuse.', 'Mars DC': 'Chemistry and attraction. Passion, with some heat.', 'Mars MC': 'Drive, ambition, leadership.', 'Mars IC': 'Restless energy at home.',
  'Jupiter AC': 'Luck and optimism.', 'Jupiter DC': 'Generous, lucky partnerships.', 'Jupiter MC': 'Career growth and good fortune at work.', 'Jupiter IC': 'A generous, growing home.',
  'Saturn AC': 'Feeling the weight of responsibility.', 'Saturn DC': 'Serious, committed partners.', 'Saturn MC': 'Hard work and slow, serious progress.', 'Saturn IC': 'A serious home life.',
  'Uranus AC': 'Freedom and reinvention.', 'Uranus DC': 'Unpredictable, exciting partners.', 'Uranus MC': 'An unusual, independent career.', 'Uranus IC': "A home that won't settle.",
  'Neptune AC': 'Dreamy, a little hard to pin down.', 'Neptune DC': 'Idealised, soulmate-style love. Keep your eyes open.', 'Neptune MC': 'Creative or spiritual work, a blurry reputation.', 'Neptune IC': 'A dreamy home with blurry edges.',
  'Pluto AC': 'Intensity and personal transformation.', 'Pluto DC': 'Intense partners.', 'Pluto MC': 'Power and intensity at work.', 'Pluto IC': 'Deep change in home and family.',
};

/**
 * The "Every Line You Have" table, built from analysis.json so the distances can't drift from the engine.
 * Lines whose nearest place is beyond `maxMiles` are folded into one closing sentence (they run over ocean).
 */
export function atlasTable(analysis: Analysis, opts: { maxMiles?: number; perLine?: number; meanings?: Record<string, string> } = {}): string {
  const { maxMiles = 200, perLine = 4, meanings = {} } = opts;
  const order = ['Venus', 'Moon', 'Mars', 'Sun', 'Jupiter', 'Mercury', 'Saturn', 'Uranus', 'Neptune', 'Pluto'];
  const sorted = [...analysis.atlas].sort((a, b) => order.indexOf(a.line.split(' ')[0]) - order.indexOf(b.line.split(' ')[0]));
  const rows: string[] = [];
  const far: string[] = [];
  for (const l of sorted) {
    const near = l.nearest.filter((n) => n.miles <= maxMiles).slice(0, perLine);
    if (!near.length) { far.push(`${l.line} (nearest ${l.nearest[0].name}, ${l.nearest[0].miles} mi)`); continue; }
    const where = near.map((n, i) => `${n.name} ${n.miles}${i === 0 ? ' mi' : ''}`).join(' · ');
    rows.push(`<tr><td class="pl">${l.line}</td><td class="dist">${where}</td><td>${meanings[l.line] ?? LINE_MEANING[l.line] ?? ''}</td></tr>`);
  }
  return `<table class="places-table">
    <colgroup><col style="width:17%"><col style="width:45%"><col></colgroup>
    <tr><th>Line</th><th>Where it runs</th><th>What it brings</th></tr>
    ${rows.join('\n    ')}
  </table>
  ${far.length ? `<p style="font-size:8.6pt;color:#777">The rest run mostly over ocean or far from big cities: ${far.join(', ')}.</p>` : ''}`;
}
