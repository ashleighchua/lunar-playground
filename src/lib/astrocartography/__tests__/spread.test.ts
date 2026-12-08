import { describe, it, expect } from 'vitest';
import { pickSpreadCities, pickCitiesForThemes, kmBetween, type ScoredCity } from '../cityScorer';
import type { AstroLine } from '../lineCalculator';

function c(name: string, lat: number, lon: number, totalScore: number): ScoredCity {
  return { name, country: name, lat, lon, population: 1, totalScore, activationCount: 1, lineActivations: [], bestActivation: null };
}

// The real Box Hill career ranking (2026-12-07): one Saturn MC line running UK -> Spain -> West Africa.
const ranked = [
  c('Manchester', 53.48, -2.24, 1.41),
  c('Birmingham', 52.49, -1.89, 1.21),
  c('Edinburgh', 55.95, -3.19, 1.1),
  c('Nantes', 47.22, -1.55, 0.96),
  c('Madrid', 40.42, -3.7, 0.77),
  c('Glasgow', 55.86, -4.25, 0.76),
  c('Valencia', 39.47, -0.38, 0.64),
  c('Abidjan', 5.36, -4.01, 0.63),
  c('Paris', 48.86, 2.35, 0.28),
];

describe('pickSpreadCities', () => {
  it('spreads picks along the line instead of three UK neighbours', () => {
    expect(pickSpreadCities(ranked, 3).map((x) => x.name)).toEqual(['Manchester', 'Madrid', 'Abidjan']);
  });

  it('never takes a city below the quality floor just because it is far away', () => {
    const picks = pickSpreadCities([c('Top', 0, 0, 1), c('Near', 0, 1, 0.9), c('FarButWeak', 0, 90, 0.1)], 2);
    expect(picks.map((x) => x.name)).toEqual(['Top', 'Near']);
  });

  it('still returns the full count when only one region has good lines, keeping picks apart where it can', () => {
    const picks = pickSpreadCities([c('A', 50, 0, 1), c('B', 50, 1, 0.95), c('C', 50, 8, 0.9), c('D', 50, 2, 0.85)], 3);
    expect(picks).toHaveLength(3);
    // C (about 570 km from A) gets in through the 500 km fallback before B (about 70 km), which only fills the last slot.
    expect(picks.map((x) => x.name)).toEqual(['A', 'B', 'C']);
  });

  it('measures real distances', () => {
    expect(Math.round(kmBetween(ranked[0], ranked[1]))).toBeGreaterThan(100);
    expect(Math.round(kmBetween(ranked[0], ranked[1]))).toBeLessThan(130);
  });
});

describe('pickCitiesForThemes', () => {
  // Two straight north-south lines: a strong career line (Saturn MC) at lon 0 and a love line (Venus DC) at lon 100.
  const meridian = (planet: string, angle: string, lon: number): AstroLine =>
    ({ planet, angle, points: Array.from({ length: 121 }, (_, i) => ({ lat: -60 + i, lon })) }) as unknown as AstroLine;
  const lines = [meridian('Saturn', 'MC', 0), meridian('Venus', 'DC', 100)];
  const cities = [
    { name: 'CareerA', country: 'X', lat: 50, lon: 0.1, population: 1 },
    { name: 'CareerB', country: 'X', lat: 20, lon: 0.2, population: 1 },
    { name: 'CareerC', country: 'X', lat: -10, lon: 0.1, population: 1 },
    { name: 'LoveA', country: 'Y', lat: 30, lon: 101, population: 1 },
  ];
  const career = [{ planet: 'Saturn', angle: 'MC' as const, weight: 1 }];
  const love = [{ planet: 'Venus', angle: 'DC' as const, weight: 0.5 }];

  it('gives every chosen theme at least one city, even when another theme scores higher everywhere', () => {
    const names = pickCitiesForThemes(cities, lines, [love, career], 3).map((c) => c.name);
    expect(names).toContain('LoveA');
    expect(names).toHaveLength(3);
  });
});
