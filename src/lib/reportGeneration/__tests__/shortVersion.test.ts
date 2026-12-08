import { describe, it, expect } from 'vitest';
import { buildShortVersion } from '../shortVersion';
import type { OrderFacts, CityFacts } from '../buildFacts';

function city(name: string, lines: [string, string, number][]): CityFacts {
  return {
    name,
    country: 'Testland',
    lat: 0,
    lon: 0,
    lineActivations: lines.map(([planet, angle, distance]) => ({ planet, angle, distance })),
    angularityFacts: { sectionId: name, facts: [] },
    placementFacts: [],
  } as unknown as CityFacts;
}

function facts(cities: CityFacts[], risingLongitude = 105): OrderFacts {
  return { chart: { rising: { sign: 'Cancer', longitude: risingLongitude } }, cities } as unknown as OrderFacts;
}

describe('buildShortVersion', () => {
  const cities = [
    city('Kyoto', [['Venus', 'MC', 105]]),
    city('Bali', [['Venus', 'DC', 40], ['Uranus', 'DC', 86]]),
    city('Prague', [['Jupiter', 'AC', 4]]),
  ];

  it("answers each theme the client chose with the city whose line fits it best, from facts only", () => {
    const sv = buildShortVersion(['love'], facts(cities), { hasNatalChart: false });
    expect(sv.answers[0]).toBe('For love, look at Bali first: Venus on your Descendant, about 40 miles away.');
    expect(sv.ranking.map((r) => r.city)).toEqual(['Bali', 'Kyoto', 'Prague']);
    expect(sv.ranking[0].why).toBe('Love & Relationships · strong');
  });

  it("names the closest line overall when the theme answers didn't, and labels non-theme cities honestly", () => {
    const sv = buildShortVersion(['love'], facts(cities), { hasNatalChart: false });
    expect(sv.answers.some((a) => a.startsWith('Your closest line overall is Jupiter on your Ascendant, about 4 miles away in Prague'))).toBe(true);
    expect(sv.ranking.find((r) => r.city === 'Prague')!.why).toMatch(/^Not a love line/);
  });

  it('counts Venus on the Midheaven as an indirect love line, ranked below a direct one (the Box Hill case)', () => {
    const boxHill = [
      city('Kyoto', [['Venus', 'MC', 105]]),
      city('Chiang Mai', [['Mars', 'AC', 1]]),
      city('Prague', [['Jupiter', 'AC', 4]]),
      city('Tbilisi', [['Venus', 'AC', 85]]),
    ];
    const sv = buildShortVersion(['love'], facts(boxHill), { hasNatalChart: false });
    expect(sv.answers[0]).toBe(
      'For love, look at Tbilisi first: Venus on your Ascendant, about 85 miles away. Kyoto is next, with Venus on your Midheaven, about 105 miles away, which brings love through your public life.',
    );
    expect(sv.ranking.slice(0, 2).map((r) => [r.city, r.why])).toEqual([
      ['Tbilisi', 'Love & Relationships · strong'],
      ['Kyoto', 'Love through your public life · strong'],
    ]);
  });

  it('says plainly when no city has a line for a theme, instead of inventing one', () => {
    const sv = buildShortVersion(['career'], facts(cities), { hasNatalChart: false });
    expect(sv.answers[0]).toBe('For work and career, none of these cities has a line close enough to count.');
    expect(sv.honest.some((h) => h.includes('work and career line'))).toBe(true);
  });

  it('flags a rising sign within a degree of the sign edge, but only when the report shows the natal chart', () => {
    const edge = facts(cities, 90.4); // 0.4 degrees into Cancer
    expect(buildShortVersion(['love'], edge, { hasNatalChart: true }).honest.some((h) => h.includes('rising right at the edge'))).toBe(true);
    expect(buildShortVersion(['love'], edge, { hasNatalChart: false }).honest.some((h) => h.includes('rising right at the edge'))).toBe(false);
  });

  it('calls a city with no close lines neutral ground', () => {
    const sv = buildShortVersion(['love'], facts([...cities, city('Oslo', [['Saturn', 'IC', 450]])]), { hasNatalChart: false });
    expect(sv.ranking.find((r) => r.city === 'Oslo')!.why).toBe('Neutral ground');
    expect(sv.honest.some((h) => h.startsWith('Oslo has no lines close enough'))).toBe(true);
  });
});
