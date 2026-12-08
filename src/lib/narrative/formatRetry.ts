import { NoObjectGeneratedError } from 'ai';

/**
 * A model answer that doesn't match the zod schema (e.g. 4 bullets where the
 * schema says exactly 3) makes generateObject throw NoObjectGeneratedError.
 * Uncaught, that one extra bullet failed the whole order into
 * held-for-review: it happened on Ashleigh's own natal sample (2026-12-08,
 * Practical Takeaways). The generators now treat it as a failed attempt and
 * retry with this note, like a grounding or style violation.
 */
export function formatRetryNote(e: unknown): string | null {
  if (!NoObjectGeneratedError.isInstance(e)) return null;
  const detail = (e.cause instanceof Error ? e.cause.message : e.message).replace(/\s+/g, ' ').slice(0, 400);
  return `\n\nYOUR PREVIOUS ANSWER DID NOT MATCH THE REQUIRED FORMAT (${detail}). Return exactly the fields described, with exactly the number of items each one asks for.`;
}
