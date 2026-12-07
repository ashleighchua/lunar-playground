import { describe, it, expect } from 'vitest';
import { renderNextSteps, buildTocEntries, type CitySection, type ReportContent } from './template';

function city(name: string, whatToDo: string[]): CitySection {
  return {
    name,
    country: 'Testland',
    nickname: '',
    tagline: '',
    badges: [],
    intro: '',
    placements: whatToDo.map((w) => ({ planet: 'Venus', angle: 'DC', header: 'VENUS ON DESCENDANT', body: '', whatToDo: w, reflect: '' })),
    combinedEnergy: [],
    bottomLine: '',
  };
}

describe('renderNextSteps (relocation)', () => {
  it("reuses each city's first grounded whatToDo verbatim and nothing else from the placements", () => {
    const html = renderNextSteps([city('Lisbon', ['Walk the river at sunset.', 'Second step.']), city('Porto', ['Book a cooking class.'])]);
    expect(html).toContain('<strong>Lisbon:</strong> Walk the river at sunset.');
    expect(html).toContain('<strong>Porto:</strong> Book a cooking class.');
    expect(html).not.toContain('Second step.');
  });

  it('escapes the reused prose', () => {
    expect(renderNextSteps([city('A', ['Try <b>this</b> & that'])])).toContain('Try &lt;b&gt;this&lt;/b&gt; &amp; that');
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
