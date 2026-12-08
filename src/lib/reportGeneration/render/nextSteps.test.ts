import { describe, it, expect } from 'vitest';
import { renderNextSteps, buildTocEntries, type CitySection, type ReportContent } from './template';

function city(name: string, whatToDo: string[], planet: CitySection['placements'][number]['planet'] = 'Venus'): CitySection {
  return {
    name,
    country: 'Testland',
    nickname: '',
    tagline: '',
    badges: [],
    intro: '',
    placements: whatToDo.map((w) => ({ planet, angle: 'DC', header: 'VENUS ON DESCENDANT', body: '', whatToDo: w, reflect: '' })),
    combinedEnergy: [],
    bottomLine: '',
  };
}

describe('renderNextSteps (relocation)', () => {
  it("groups cities by their main line's planet, one experiment per side, cities named in report order", () => {
    const html = renderNextSteps([
      city('Portland', ['x'], 'Venus'),
      city('Punta del Este', ['x'], 'Saturn'),
      city('Paramaribo', ['x'], 'Saturn'),
    ]);
    expect(html).toContain('<strong>Being liked for your taste and warmth</strong> <span class="try-cities">(Portland)</span>');
    expect(html).toContain('<strong>Being respected for solid, finished work</strong> <span class="try-cities">(Punta del Este, Paramaribo)</span>');
    expect(html).toContain('Pick one experiment');
  });

  it("doesn't reuse the city pages' \"what to do here\" lines, which mean doing it in the city", () => {
    expect(renderNextSteps([city('Lisbon', ['Walk the river at sunset.'])])).not.toContain('Walk the river');
  });

  it('says so when every city brings out the same side, instead of offering a choice', () => {
    const html = renderNextSteps([city('A', ['x'], 'Saturn'), city('B', ['x'], 'Saturn')]);
    expect(html).toContain('All your cities bring out the same side of you');
    expect(html).not.toContain('Pick one experiment');
  });

  it('escapes city names', () => {
    expect(renderNextSteps([city('A & <B>', ['x'])])).toContain('A &amp; &lt;B&gt;');
  });

  it('renders nothing, and adds no ToC row, when no city has a full placement', () => {
    expect(renderNextSteps([city('Lisbon', [])])).toBe('');
    const content = { themeHighlights: [], cities: [city('Lisbon', [])], closingReflection: undefined } as unknown as ReportContent;
    expect(buildTocEntries(content).map((e) => e.title)).not.toContain('Your next 30 days');
  });

  it('keeps the hook scripts/fulfil uses to drop the page', () => {
    expect(renderNextSteps([city('Lisbon', ['x'])])).toContain('<main class="page page-break next-steps">');
  });
});
