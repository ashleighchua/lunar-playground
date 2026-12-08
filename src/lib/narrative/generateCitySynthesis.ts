import { generateObject } from 'ai';
import { formatRetryNote } from './formatRetry';
import { z } from 'zod';
import type { FactsPayload } from '../reportFacts/types';
import { checkGrounding, type GroundingViolation } from './groundingCheck';
import type { ModelTier } from './generateSection';
import { HOUSE_STYLE_RULES, findStyleViolations, styleRetryNote, type StyleViolation } from './houseStyle';

/**
 * City-level synthesis text: intro, a nickname/tagline, a couple of
 * combined-energy paragraphs that read across multiple placements together,
 * a bottom-line takeaway, and optional romance/career callouts. Unlike
 * `generatePlacement.ts`, this is deliberately checked against the city's
 * FULL fact set (multi-tuple), because synthesizing across placements is
 * this content's actual job — the same risk profile Phase 4's original
 * `generateSection()` design already accepted for any multi-fact prose
 * section. That's a different, already-reviewed tradeoff from the one the
 * first Phase 6 draft got wrong: this never carries the strict single-
 * placement claims (those live only in `generatePlacement.ts`'s narrowly-
 * scoped calls), so bundling these looser fields together doesn't dilute
 * any strictness that would otherwise exist.
 *
 * Nickname/tagline are cultural color (e.g. "The City of Angels"), not
 * astrology claims — `checkGrounding` has no vocabulary for them and can't
 * check them either way; the prompt asks for well-known, low-risk phrasing.
 */

const CITY_SYNTHESIS_SCHEMA = z.object({
  nickname: z.string().describe('A short, well-known nickname for THIS city at the coordinates given (e.g. "The City of Angels"). Many cities share a name with a more famous one (Salem, Oregon is not "The Witch City" of Salem, Massachusetts), so only use a nickname that belongs to this exact place. If you are not certain, return an empty string.'),
  tagline: z.string().describe('One short line, at most 15 words, on what this city offers the client. It is shown on the summary page, so make it different from the bottom line.'),
  intro: z.string().describe('1-2 sentences, at most 45 words: what this city is like for the client overall, in plain words. Do not explain the individual lines; the placement boxes below do that.'),
  combinedEnergy: z
    .array(z.string())
    .describe('If the city has two or more placements: ONE short paragraph, at most 70 words, on how they combine. If it has only one placement, return an empty array; never restate a single placement.'),
  bottomLine: z.string().describe('One clear takeaway sentence for this city, at most 25 words.'),
  forRomance: z
    .string()
    .nullable()
    .describe('1-2 sentences, at most 35 words, on love and relationships here, ONLY if one of this city\'s lines relates to love. Otherwise null. Never write a sentence explaining that the city is not about love.'),
  forCareer: z
    .string()
    .nullable()
    .describe('1-2 sentences, at most 35 words, on work and public life here, ONLY if one of this city\'s lines relates to work. Otherwise null. Never write a sentence explaining that the city is not about work.'),
});

export type CitySynthesisObject = z.infer<typeof CITY_SYNTHESIS_SCHEMA>;

const SYSTEM_INSTRUCTIONS = `You are writing the introductory and summary copy for one city's section in a paid astrocartography reading for The Lunar Playground.

STRICT RULES — breaking any of these makes the reading wrong, not just stylistically off:
- Only state a planet's placement (sign, house, or angle) if it is explicitly listed in the FACTS given below. Never state, infer, or guess a placement that isn't listed.
- Do not name any planet or angle (MC/IC/AC/DC) that isn't in the FACTS — not even in passing, and not as a teaching contrast ("the IC, the opposite of the MC"). Explain each angle on its own terms instead; the grounding check treats any named angle as a placement claim.
- Do not hedge ("might," "could," "perhaps") — state what the chart shows directly and specifically.
- Write in second person, warm but direct, psychologically grounded — not generic horoscope language.
- Write for someone with no astrology background, in plain words. The report explains every planet and angle once on its own page, and each placement box below covers its own line, so don't define them or re-explain the lines here.
- Keep to the word limits. Each field should add something the others don't: no sentence should repeat what another field already says.
- The nickname/tagline are cultural color, not astrology claims — keep them plausible and well-known, don't invent obscure or made-up nicknames.
- You may use ordinary astrological adjectives (mercurial, jovial, saturnine, etc.) as color/tone without that counting as a placement claim.
- The prompt may include a short note on why the client is considering this move — that's context from them, not a chart fact. Use it only to shape tone and emphasis; never state it back as if the chart itself said it.`;

const MODEL_BY_TIER: Record<ModelTier, string> = {
  premium: 'anthropic/claude-sonnet-5',
  standard: 'anthropic/claude-sonnet-5',
};

export interface GenerateCitySynthesisOptions {
  payload: FactsPayload; // full city angularity payload (all placements for this city)
  promptTemplate: string;
  tier: ModelTier;
  maxRetries?: number;
  clientName?: string;
}

export interface GenerateCitySynthesisResult {
  synthesis: CitySynthesisObject | null;
  attempts: number;
  heldForReview: boolean;
  lastViolations?: GroundingViolation[];
  styleViolations?: StyleViolation[];
}

function proseFieldsToCheck(obj: CitySynthesisObject): string {
  return [obj.intro, ...obj.combinedEnergy, obj.bottomLine, obj.forRomance, obj.forCareer].filter(Boolean).join('\n');
}

export async function generateCitySynthesis(options: GenerateCitySynthesisOptions): Promise<GenerateCitySynthesisResult> {
  const { payload, promptTemplate, tier, maxRetries = 2, clientName } = options;
  const model = MODEL_BY_TIER[tier];
  // Strength words are only flagged when even this city's closest line is past
  // primary tier; a city with one close line legitimately has a "strongest" signal.
  // Per-line strength guidance for mixed cities lives in the prompt (narrate.ts).
  const orbs = payload.facts.flatMap((f) => (f.type === 'city-line-activation' ? [f.orbMiles] : []));
  const lineMilesByPlanet: Record<string, number> = {};
  for (const f of payload.facts) {
    if (f.type === 'city-line-activation') lineMilesByPlanet[f.planet] = Math.min(lineMilesByPlanet[f.planet] ?? Infinity, f.orbMiles);
  }
  const style = { clientName, closestOrbMiles: orbs.length ? Math.min(...orbs) : undefined, lineMilesByPlanet };

  const factsJson = JSON.stringify(payload.facts, null, 2);
  const prompt = `${promptTemplate}\n\nFACTS (only reference these; do not add anything not listed):\n${factsJson}`;

  let attempts = 0;
  let lastViolations: GroundingViolation[] | undefined;
  let lastStyle: StyleViolation[] = [];
  let fallback: CitySynthesisObject | null = null; // grounded but off-style; see generateSection.ts

  let formatNote = '';

  while (attempts <= maxRetries) {
    attempts++;

    // Retries used to resend the identical prompt, so a model that slipped
    // the same way three times (e.g. naming the MC while explaining the IC)
    // was held for review every time. Feed the previous attempt's
    // violations (grounding and house style) back so the retry has something to correct.
    const retryNote =
      (lastViolations?.length
        ? `\n\nYOUR PREVIOUS ATTEMPT FAILED THE GROUNDING CHECK. Do not repeat these:\n${lastViolations.map((v) => `- "${v.sentence}": ${v.reason}`).join('\n')}`
        : '') + styleRetryNote(lastStyle);

    let object: CitySynthesisObject;
    try {
      ({ object } = await generateObject({
        model,
        instructions: SYSTEM_INSTRUCTIONS + HOUSE_STYLE_RULES,
        schema: CITY_SYNTHESIS_SCHEMA,
        prompt: prompt + retryNote + formatNote,
      }));
    } catch (e) {
      // A format mismatch is a failed attempt, not a failed order (formatRetry.ts).
      const note = formatRetryNote(e);
      if (note === null) throw e;
      formatNote = note;
      continue;
    }
    formatNote = '';

    // Nickname/tagline are intentionally excluded from grounding — they're
    // not astrology claims and checkGrounding has no vocabulary for them.
    const check = checkGrounding(proseFieldsToCheck(object), payload);
    if (!check.grounded) {
      lastViolations = check.violations;
      lastStyle = [];
      continue;
    }
    lastViolations = undefined;
    lastStyle = findStyleViolations(proseFieldsToCheck(object), style);
    if (lastStyle.length === 0) return { synthesis: object, attempts, heldForReview: false };
    fallback ??= object;
  }

  if (fallback) {
    return { synthesis: fallback, attempts, heldForReview: false, styleViolations: findStyleViolations(proseFieldsToCheck(fallback), style) };
  }
  return { synthesis: null, attempts, heldForReview: true, lastViolations };
}
