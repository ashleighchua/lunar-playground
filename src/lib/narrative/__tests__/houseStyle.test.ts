import { describe, it, expect } from 'vitest';
import { polishProse, polishDeep, findStyleViolations, findAiTells } from '../houseStyle';
import { strengthLabel, lineStrengthList } from '../../reportGeneration/narrate';

// Inputs below are real sentences (or close paraphrases) that reached Fiverr PDFs before hand edits.
describe('polishProse', () => {
  it('turns a single em dash into a colon and a pair into commas', () => {
    expect(polishProse('Florence is about love — and comfort.')).toBe('Florence is about love: and comfort.');
    expect(polishProse('Your Sun — the core of you — sits in Pisces.')).toBe('Your Sun, the core of you, sits in Pisces.');
  });

  it('uses a comma when the sentence already has a colon', () => {
    expect(polishProse('One thing: this line — your Venus line — is close.')).toBe('One thing: this line, your Venus line, is close.');
    expect(polishProse('Note: love arrives — slowly.')).toBe('Note: love arrives, slowly.');
  });

  it('repairs the literal \\u2014 escape the model sometimes writes', () => {
    expect(polishProse('partnership \\u2014 how you come across')).toBe('partnership: how you come across');
  });

  it('strips stray HTML the model leaks into plain fields', () => {
    expect(polishProse('rather than an overwhelming pull.</p>')).toBe('rather than an overwhelming pull.');
  });

  it('rounds decimal miles properly (not truncation)', () => {
    expect(polishProse("you're 26.9 miles from the exact line")).toBe("you're 27 miles from the exact line");
    expect(polishProse('at 187.4 miles')).toBe('at 187 miles');
    expect(polishProse('172.6 mi away')).toBe('173 mi away');
  });

  it('keeps number ranges readable and leaves hyphenated dates alone', () => {
    expect(polishProse('lines 300–600 miles out')).toBe('lines 300 to 600 miles out');
    expect(polishProse('born 1975-03-15')).toBe('born 1975-03-15');
  });

  it('fixes "a undertone" left behind by edits', () => {
    expect(polishProse('a undertone rather than a main theme')).toBe('an undertone rather than a main theme');
  });
});

describe('polishDeep', () => {
  it('polishes nested prose but leaves headers and svg untouched', () => {
    const out = polishDeep({ intro: 'a — b', placements: [{ header: 'VENUS ON DC — LOVE', body: '12.6 miles' }], mapSvg: '<svg>—</svg>' });
    expect(out).toEqual({ intro: 'a: b', placements: [{ header: 'VENUS ON DC — LOVE', body: '13 miles' }], mapSvg: '<svg>—</svg>' });
  });
});

describe('findStyleViolations', () => {
  it('flags strength words when even the closest line is past primary tier', () => {
    const v = findStyleViolations('Tokyo gives your career real support.', { closestOrbMiles: 349 });
    expect(v.map((x) => x.reason).join()).toContain('faint background');
  });

  it('allows strength words when a close line earns them', () => {
    expect(findStyleViolations('The strongest signal here is Venus.', { closestOrbMiles: 27 })).toEqual([]);
  });

  it('flags a faint planet sold as strong even in a city with a close line', () => {
    const lineMilesByPlanet = { Venus: 8, Uranus: 336 };
    const v = findStyleViolations('Your Uranus line sits right on this angle here.', { closestOrbMiles: 8, lineMilesByPlanet });
    expect(v[0].reason).toContain('Uranus');
    // Naming a genuinely close planet alongside is fine.
    expect(findStyleViolations('Venus sits almost exactly on this angle, with Uranus further out.', { closestOrbMiles: 8, lineMilesByPlanet })).toEqual([]);
  });

  it("flags invented plans from the client's motivations", () => {
    // One finding per text is enough to trigger a retry with the note.
    expect(findStyleViolations('Since you are moving to be near someone you love, this matters.')).toHaveLength(1);
    expect(findStyleViolations('This is useful energy for your career move.')).toHaveLength(1);
    expect(findStyleViolations('As you are weighing this move, notice it.')[0].reason).toContain('plans');
  });

  it("flags a paragraph opening with the client's name, case-insensitively", () => {
    expect(findStyleViolations('Amanda, your Sun sits in Leo.', { clientName: 'amanda' })).toHaveLength(1);
    expect(findStyleViolations('Your Sun sits in Leo, Amanda.', { clientName: 'Amanda' })).toEqual([]);
  });

  it('flags dashes and decimal miles that slipped through', () => {
    const reasons = findStyleViolations('Close — 26.9 miles away.').map((x) => x.reason);
    expect(reasons).toEqual(['uses an em/en dash', 'gives a distance with decimals; use whole miles']);
  });
});

describe('AI tells', () => {
  it('flags machine-sounding vocabulary, filler adverbs and contrast scaffolds', () => {
    expect(findAiTells('This city lets you truly unlock your journey.').map((v) => v.reason)).toEqual(
      expect.arrayContaining(['uses AI-sounding vocabulary', 'leans on a filler adverb']),
    );
    expect(findAiTells("It's not just a place to live, but a place to grow.")[0].reason).toMatch(/not just X but Y/);
    expect(findAiTells("It isn't about the city. It's about you.")[0].reason).toMatch(/isn't about X/);
  });

  it('leaves plain, specific prose alone (including Pluto transformation and section names)', () => {
    expect(findAiTells('Pluto on your MC brings transformation at work. Your Relationship Blueprint shows why.')).toEqual([]);
    expect(findAiTells('Lisbon runs your Venus line about 20 miles away. Try a week of evenings out.')).toEqual([]);
  });

  it('flags leaning on "rather than" and piled-up hedging, but allows a little of each', () => {
    const reasons = (t: string) => findStyleViolations(t).map((v) => v.reason);
    expect(reasons('You lead with taste rather than force, and with warmth rather than noise.').some((r) => r.includes('rather than'))).toBe(true);
    expect(reasons('You may feel bolder here. People might notice, and it could likely tend to show at work.').some((r) => r.startsWith('hedges too much'))).toBe(true);
    expect(findStyleViolations('You lead with taste rather than force. People may notice.')).toEqual([]);
  });

  it('catches the softer contrasts the Box Hill test run still produced', () => {
    // Both are verbatim from the 2026-12-07 test run.
    expect(findAiTells("In Kyoto, being likable and having good taste isn't incidental, it's part of your reputation here.")[0].reason).toMatch(/isn't X, it's Y/);
    const tails = findStyleViolations("It's a city that rewards grace, not pushiness. You lead with charm, not force.").map((v) => v.reason);
    expect(tails.some((r) => r.includes('", not X"'))).toBe(true);
    expect(findStyleViolations('It is a reflective tool, not a verdict.')).toEqual([]);
  });

  it('flags house-number lists and piles of house numbers, but allows one explained house', () => {
    // From Ashleigh's own natal sample (2026-12-08).
    const reason = 'leans on house numbers; name the life area in everyday words and mention a house at most once';
    expect(findStyleViolations('Your chart clusters heavily in the houses of thinking, earning, and friendship (the 2nd, 3rd, and 11th).').map((v) => v.reason)).toContain(reason);
    expect(findStyleViolations('A stack of planets in your third house. Next to that, your second house. Then your eleventh house.').map((v) => v.reason)).toContain(reason);
    expect(findStyleViolations('Your Sun sits in your 3rd house, the part of your chart about how you talk and think.')).toEqual([]);
  });

  it('feeds into findStyleViolations so narration retries on them', () => {
    expect(findStyleViolations('Embrace the energy here.').some((v) => v.reason === 'uses AI-sounding vocabulary')).toBe(true);
  });
});

describe('strength labels for prompts', () => {
  it('follows the tiers.ts bands', () => {
    expect(strengthLabel(8)).toBe('close to exact');
    expect(strengthLabel(121)).toBe('strong');
    expect(strengthLabel(181)).toBe('noticeable but softer');
    expect(strengthLabel(392)).toContain('faint');
  });

  it('lists each line rounded with its label', () => {
    expect(lineStrengthList([{ planet: 'Venus', angle: 'DC', distance: 26.9 }])).toBe('- Venus DC, about 27 miles (close to exact)');
  });
});
